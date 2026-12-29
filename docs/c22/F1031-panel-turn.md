# F1031 — panel rekrutacji i przygotowanie późnych tur

## Czy gra zatrzymała się na 0%?

W pięciu kolejnych turach jednej kampanii pasek przeszedł od 0% do 6% w ciągu 294,4–375,5 ms. Mediana wyniosła 347,5 ms. Najdłużej widniał komunikat „Ruchy i decyzje…” — od 8,92 do 11,22 s, z medianą 10,83 s. Mierzyliśmy odstępy między zmianami napisów w interfejsie. Ustalenie kosztu poszczególnych funkcji silnika wymaga osobnego pomiaru.

| Przejście | Do potwierdzenia końca tury | Wywołanie → 0% | 0%→6% |
| --- | ---: | ---: | ---: |
| T101→T102 | 12 674 ms | 6,6 ms | 309,9 ms |
| T102→T103 | 15 124 ms | 0,4 ms | 294,4 ms |
| T103→T104 | 16 651 ms | 0,7 ms | 375,5 ms |
| T104→T105 | 15 839 ms | 0,8 ms | 369,8 ms |
| T105→T106 | 16 175 ms | 0,7 ms | 347,5 ms |

Wczytaliśmy turę 101 na małej mapie z ziarnem 99 w archiwalnej wersji testowej R7 opartej na F1024. Wywoływaliśmy `__nnsMeasureDebug.endTurn()` bez klikania przycisku. Następnie sprawdzaliśmy numer tury i stan przetwarzania. Czas do potwierdzenia końca tury obejmuje odstęp do kolejnego odczytu.

Gracz nie miał Galery. Test nie wykrył okna wymagającego decyzji. Próba odbyła się z wyłączonym rysowaniem mapy. Zgłoszenie zawieszenia pozostaje otwarte.

## Czy po ponownym otwarciu panel pokazuje aktualną kolejkę?

W trzech powtórzeniach panel rekrutacji z wersji `37b354dcc` poprawnie wyświetlił zmianę po odświeżeniu i po ponownym otwarciu.

| Miasta w próbie | Miasta mogące rekrutować | Kolejka przed zmianą | Po odświeżeniu | Po ponownym otwarciu |
| ---: | ---: | ---: | ---: | ---: |
| 12 | 10 | 0 | 9 | 9 |
| 42 | 36 | 0 | 31 | 31 |

Do panelu przekazaliśmy przygotowane dane dla jednego typu jednostki, wojownika. Zmiana kolejki pochodziła z danych testowych. Próba nie obejmowała składania zamówień, obliczania zbiorczych wartości z rzeczywistych miast ani przejść do pełnego ekranu.

W obu próbach przeglądarka nie zgłosiła błędów strony ani żądań kontekstu WebGL.
