
## R2-T — zakres pomiaru i NIE_ZMIERZONO (odpowiedź na zarzut 1 i 2)

- Pomiar wykonano realnym `generateMap` z gra/src (narzędzie `pomiary/params-mass-v1.cjs`, surowe dane `pomiary/masy-surowe/*.json` i logi `*.log`).
- Zakres: 4 typy × 4 rozmiary (Malenki, Mały, Standardowy, Duży) × ziarna 42 / 7 / 123 (12 map na typ, 48 map łącznie).
- Ogromny: 4 typy × ziarno 42. Czas pojedynczej mapy 970–1210 s (4 procesy równolegle na 4 rdzeniach, 15 GB RAM).
- **Superogromny (672×476): NIE_ZMIERZONO.** Powód: jedna mapa Ogromny trwała 16–20 min przy równoległych procesach, a Super Huge ma ok. 4× większą powierzchnię (319 872 vs 79 968 pól). Szacowany czas jednej mapy to ponad godzinę na proces, co nie mieści się w tej rundzie. Wartości superogromny w macierzach są oznaczone NIE_ZMIERZONO, a nie wyliczone.
- Typ Pangea ma w tym zestawie jedną masę na wszystkich rozmiarach do Duży i na Ogromny (ziarno 42).
- Mapy są generowane z rzekami (domyślny tryb `main+medium`), tak jak w grze. Czas generacji to wynik informacyjny, nie parametr gry.

## R2-P — zakres punktu (b) i kontrola niezależna (odpowiedź na zarzut 5)

- Kontrola 15 komórek w `PARAMETRY-MACIERZE-R2.md` (sekcja „Kontrola niezależna”) losuje komórki z puli 11 macierzy generatorem LCG (seed 2026) i wylicza każdą wartość osobnym kodem, wywołując realne funkcje z etykiet wiersza i kolumny (bez wartości wejściowych, które wypisał generator macierzy). Wynik: 15/15.
- Ograniczenie uczciwe: obie ścieżki wywołują te same funkcje gra/src, więc kontrola sprawdza spójność pipeline'u z etykietami, nie poprawność samych funkcji. Poprawność kodu nie była przedmiotem tej rundy.
