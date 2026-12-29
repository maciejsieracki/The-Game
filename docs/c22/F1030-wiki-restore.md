# F1030 — kontrola Wiki i próba odtworzenia

Kontrolę statyczną przeprowadzono dla bazowego commita `abd8e4783f1a46de366d10fb0af392dcb8d42110`. Plik HTML ma SHA-256 `65392b955e42f0e0009866a6d41869a663a334c3c6df0c77323af2cd0feedd9c`, zgodny z bajtami pliku w tym commicie.

W Roboczej wszystkie 22 części poradnika i 188 wpisów encyklopedii są zgodne z wynikiem generatora i zapisanymi danymi JSON. Kontrola wykryła celowo podmieniony tytuł poradnika i usunięty wpis encyklopedii.

W opisie rekrutacji sprawdziliśmy ręcznie, że zwiadowca kosztuje 0 MP i że rekrutacja nie zabiera mieszkańców. Sprawdziliśmy również opisy dwóch niezależnych ciągów budynków.

- Spichlerz daje 3 miejsca. Spichlerz Królewski zastępuje go i daje łącznie 7 miejsc.
- Studnia, akwedukt i łaźnia dają po 4 miejsca. Akwedukt wymaga studni, a łaźnia wymaga działającego akweduktu.

Z podstawą 5 daje to 24 miejsca przed uwzględnieniem modyfikatora cywilizacji. Kontrola dotyczyła treści Wiki w pliku HTML. Nie uruchamialiśmy kodu strony ani renderowania w przeglądarce.

## Odtworzenie Roboczej

W osobnym katalogu odtworzyliśmy F1023 w miejsce F1024, a następnie przywróciliśmy F1024. Rozmiary i sumy poniżej dotyczą pliku `Gra-ROBOCZA.html` w każdym wydaniu.

- F1024 to commit `b0d913a563311c844318e72518103894f2538898`, 21 651 485 bajtów, SHA-256 `65392b955e42f0e0009866a6d41869a663a334c3c6df0c77323af2cd0feedd9c`.
- F1023 to commit `5e40947d6026fe86bdede4a50a9ccff05959dd89`, 21 649 550 bajtów, SHA-256 `c16d635ae4c75b7a96abf3bdc29a4cecbc94f14a1efc9c1da7fdd53b06bcce19`.

Oficjalny weryfikator potwierdził zgodność F1024, F1023 oraz przywróconej kopii F1024. Po przywróceniu zgadzały się ścieżki i zawartość wszystkich plików. Dodatkowe kontrole wykryły zmienioną zawartość, dowiązanie symboliczne i nadmiarowy plik. Próba nie zmieniła Roboczej ani gałęzi Git.
