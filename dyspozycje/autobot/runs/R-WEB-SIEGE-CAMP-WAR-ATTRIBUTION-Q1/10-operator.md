STATUS: PASS-WITH-NOTES
DOMAIN: GAME

Etap 5/11. CampOwnerByHex wybierał pierwszą jednostkę innego właściciela na heksie obozu. Mógł pokolorować obóz według Harappy, chociaż heks spełniał warunek wojny dzięki obecności Egiptu. Wybór koloru korzysta teraz z tego samego warunku wojny co kwalifikacja heksu. Etykieta pokazuje nazwę faktycznego oblegającego, jeśli gracz go zna. Zawarcie pokoju i wczytanie starych zapisów nadal korzystają z istniejącej walidacji.

Weryfikacja: tsc 0; ai-no-siege-without-war-r2 11/11; ai-siege-requires-war 49/49; map-siege 6/6. Test regresji na starej implementacji: kolor Harappy (2), oczekiwany Egipt (1).

Limity: zapis ze zrzutu nieobecny, tożsamość faktycznego oblegającego na tym zapisie niepotwierdzona. Etykieta w przeglądarce do sprawdzenia. Następny etap: niezależny Evaluator.
