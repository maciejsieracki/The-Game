# FAKTY — R-WEB-MAP-GEN-TIME-COST-DECISION-Q54 (jedyne źródło faktów dla pytania)

Źródło: raport obrony runda 2 oraz kontrola końcowa tematu R-WEB-MAP-RIVER-Q47B-COAST-STREAMS-Q1 (pomiary na maszynie 4-rdzeniowej, obciążonej innymi procesami; rozrzut duży, dlatego podano mediany z 5 powtórzeń i wartości minimalne; nie ma pomiaru w przeglądarce gracza).

## Sytuacja w grze
- Nowe krótkie rzeki do morza (decyzja Q40=C) i ich rozszerzenie na lądy od 57 pól (Q47=B) wydłużają czas generowania mapy przy starcie nowej gry.
- Mediany czasu generowania, baza (obecna gra) → nowa wersja (z krótkimi rzekami): 84×60 kontynenty 3,4–3,9 s → 5,9–7,5 s (wzrost 52–116%); 84×60 pangea 2,3 s → 9,0 s (wzrost 287%; własny pomiar Evaluatora: baza 1,8–3,1 s, nowa wersja 9–10 s); 168×120 kontynenty 56,5 s → 69,7 s (+23%); 168×120 Ziemia 33,9 s → 52,1 s (+54%); 168×120 pangea 14,4 s → 31,1 s (+116%).
- Za większość narzutu odpowiadają krótkie rzeki z Q40=C (kolumna „bez wariantu B” ma ten sam rząd wielkości); wariant B (Q47=B) dokłada czas wyraźnie tylko na jednej zmierzonej mapie (168×120 kontynenty: +30% mediana) — na pozostałych różnica mieści się w szumie (od −13% do +10%).
- Cel zapisany w zleceniu: wzrost czasu nie większy niż 20%. Nie jest spełniony.
- NIE zmierzono: która faza generatora traci czas; czas w przeglądarce (na urządzeniu gracza); czy gracz odczuje to jako problem (to subiektywne).
- Pełny test regresji generatora map nie zakończył się w 30 minut ani na obecnej wersji, ani na nowej (wynik NIE zmierzony).

## Kierunki (jedna decyzja: co z kosztem czasu)
- Kierunek 1: zaakceptować dłuższe generowanie i wdrożyć krótkie rzeki; gracz czeka dłużej przy starcie nowej gry (na 84×60 kilka sekund więcej, na największych mapach kilkanaście–kilkadziesiąt sekund więcej); żadna dodatkowa praca.
- Kierunek 2: najpierw przyspieszyć generowanie (osobny temat optymalizacji), dopiero potem wdrożyć krótkie rzeki; wdrożenie opóźnione; zysk nieznany (faza nieustalona, NIE zmierzono).
- Kierunek 3: ograniczyć krótkie rzeki tak, by generowanie było tańsze (np. mniej krótkich rzek lub tylko na mniejszych lądach); wymaga zmiany wcześniejszych decyzji właściciela (Q40=C/Q47=B); mniej rzek na mapie, mniejszy koszt czasu.
- Stare zapisy bez zapisanej siatki mapy (sprzed wprowadzenia zapisu siatki) wczytane po zmianie dostałyby inną sieć rzek; nowe zapisy zapisują siatkę mapy i wczytują się identycznie (zmierzone na 2 mapach, w teście, nie w przeglądarce).
