# Turniej C-018 Q58 (wynik Sędziego; wf_efe67df7-5be)

## Naruszenia

**PROJEKT 1**
- Wariant B i Sytuacja podają, że komputery zrywają umowy "o pięć tur później". FAKTY mówią "do 5 tur później", a zmierzony przypadek to 26. tura kontra 30., czyli 4 tury. Wprowadza to w błąd co do skali.
- Wariant C, "Przeciw": "może zmienić grę tam, gdzie dziś jest zgodna, i nie wiemy, gdzie". FAKTY tego nie podają, to wymyślone ryzyko.
- Wariant C, "Za": "obejmuje też podobne rozjazdy, których nie mierzyliśmy osobno". Sugeruje, że takie rozjazdy istnieją, a FAKTY mówią tylko, że nie zmierzono, czy sąsiedztwo daje własny rozjazd.
- Żargon w treści opcji: "uzgodnioną wcześniej w ABC" (wariant A).
- Wyniki testów ("8 na 8", "7 na 8", "pozostałe zestawy testów są zielone") są w opisie wariantu, a nie w linii Szczegóły. Łamie to zasadę 1.
- Techniczne dane przypadku ("ziarno 4242") stoją w zdaniu Sytuacji, zamiast w Szczegółach.
- Wariant B, drugie "Przeciw" ("nie wiemy, czy różnica dotyczy też umów z graczem") nie jest wadą wariantu B. To uwaga o braku pomiaru.

**PROJEKT 2**
- Sytuacja: "komputer zrywa umowę o pięć tur później niż w grze ciągłej". To ta sama przesada, FAKTY mówią "do 5 tur".
- Wariant A, "Przeciw": "nowe zapisy będą zawierały dodatkowe dane, których stare wersje gry nie rozumieją". FAKTY nic o tym nie mówią, to wymyślony fakt.
- Wariant A, "Za": "gracz nie traci ani nie zyskuje przez samo zapisanie gry". To uogólnienie poza zmierzony przypadek, czyli przesadna pewność.
- Wariant C, "Za": "po wczytaniu gra jest spójna także w innych liczbach niż zaufanie". Nie zmierzono tego, a samo zapisanie licznika zaufania usunęło w pomiarze cały rozjazd.
- Sekcja "Nie zmierzono" zawiera w treści pytania odniesienia do kodu ("kod w obu ścieżkach…", "według kodu…"), a to meta-uwagi i mechanizm.
- Drugie "Przeciw" w wariancie B powtarza pierwsze.

Obie propozycje zgadzają się z FAKTY co do liczb (1010 i 332 kontra 936 i 260, tury 25–31, 26. i 30. tura, brak pomiaru sąsiedztwa i umów z graczem). Żadna nie twierdzi, że problem zgłoszony przez właściciela został odtworzony, żadna nie podaje szacunków czasu pracy, obie wspominają odwrócenie wcześniejszej decyzji. Projekt 2 jest rzetelniejszy co do tego, czego nie zmierzono, a Projekt 1 ma więcej spekulacji i żargonu.

Zwyciezca: SYNTEZA

## Pytanie finalne

## Pytanie do właściciela: R-WEB-SAVE-LOAD-ZERO-TRUST-COUNTER-IN-SAVE-DECISION-Q58

**Sytuacja w grze.**
Komputer zrywa umowy handlowe i pakty o nieagresji z partnerem, gdy jego zaufanie do tego partnera wynosi zero lub mniej przez pięć tur z rzędu. Licznik tych tur nie jest zapisywany w pliku gry. Po wczytaniu gry liczenie zaczyna się od zera, więc komputer zrywa umowę do pięciu tur później niż w grze ciągłej.

W jednym zmierzonym przypadku (zapis w 25. turze) umowa handlowa między dwoma komputerami, w grze ciągłej zerwana w 26. turze, po wczytaniu trwała do 30. tury. Od 27. tury oba komputery prowadziły inny handel i miały inny skarb: po wczytaniu 1010 i 332, w grze ciągłej 936 i 260. W tym przypadku był to jedyny zmierzony rozjazd między grą ciągłą a wczytaną.

**Cel.**
Zdecydować, czy wczytana gra ma zachowywać się tak samo jak gra ciągła także w sprawie zrywania umów, i w jakim zakresie.

**Dlaczego teraz.**
Poprawka zapisująca ten licznik jest gotowa i sprawdzona, ale nie wdrożona. Odwraca ona wcześniejszą decyzję właściciela, że ten licznik nie trafia do zapisu. Bez Twojej decyzji nie wiadomo, czy ją wdrażać.

**Wariant A (Rekomendowane): zapisywać licznik zerowego zaufania w pliku gry.**
- Co zobaczy gracz: po wczytaniu komputery zrywają umowy i pakty w tym samym momencie co w grze ciągłej. W zmierzonym przypadku skarb, miasta, jednostki i żywność wszystkich stron po wczytaniu były takie same jak w grze ciągłej, od 25. do 31. tury. Stare zapisy wczytują się jak dotąd, z licznikiem od zera.
- Za: w zmierzonym przypadku wczytanie przestaje zmieniać przebieg gry.
- Za: stare zapisy działają bez zmian, a zapis dostaje jedno dodatkowe pole tylko wtedy, gdy licznik jest większy od zera.
- Przeciw: odwraca wcześniejszą decyzję właściciela, że ten licznik nie jest zapisywany.
- Przeciw: sprawdzono jeden przypadek. Inne cywilizacje i przebiegi gry nie są zmierzone, podobnie jak wczytanie z menu z przebudową mapy i wpływ na umowy z graczem.
- Konsekwencja implementacyjna: licznik trafia do zapisu i jest odtwarzany przy wczytaniu. Format zapisu zmienia się o jedno pole. Zmiana jest gotowa.
- Konsekwencja testowa: dotychczasowe sprawdzenia przechodzą. Dochodzi jedno nowe sprawdzenie, że licznik przeżywa zapis i wczytanie. Bez odtwarzania licznika to nowe sprawdzenie nie przechodzi.

**Wariant B: zostaje jak jest, po wczytaniu licznik zaczyna od zera.**
- Co zobaczy gracz: po wczytaniu komputery zrywają umowy i pakty z partnerem do pięciu tur później niż w grze ciągłej. W zmierzonym przypadku zmieniło to handel i skarb komputerów.
- Za: brak zmian w grze i w formacie zapisu, nic nie trzeba wdrażać.
- Za: zgodne z wcześniejszą decyzją właściciela.
- Przeciw: wczytana gra zachowuje się inaczej niż gra ciągła, a w zmierzonym przypadku różnica była wyraźna w handlu i skarbie.
- Przeciw: według kodu licznik dotyczy też umów z graczem, ale wpływu na nie nie zmierzono, więc nie wiadomo, jak daleko sięga różnica.
- Konsekwencja implementacyjna: brak zmian w grze i w zapisie.
- Konsekwencja testowa: brak zmian. Obecne sprawdzenia nie wykrywają tej różnicy.

**Wariant C: zapisywać licznik zerowego zaufania oraz inne liczniki komputera zerowane przy wczytaniu (np. czas sąsiedztwa z partnerem).**
- Co zobaczy gracz: zgodność wczytanej gry z grą ciągłą próbuje objąć także sprawy zależne od czasu sąsiedztwa, nie tylko zrywanie umów.
- Za: jedna zasada dla wszystkich liczników komputera, bez późniejszych poprawek punktowych.
- Za: obejmuje całą klasę podobnych liczników, a nie tylko zmierzony przypadek.
- Przeciw: skutek licznika sąsiedztwa nie jest zmierzony. Nie wiadomo, czy daje jakikolwiek własny rozjazd, bo w zmierzonym przypadku sam zapis licznika zaufania usunął cały rozjazd.
- Przeciw: więcej zmian w zapisie i więcej kodu do sprawdzenia, a korzyść dla gracza jest niepewna.
- Konsekwencja implementacyjna: wszystko z wariantu A, plus znalezienie pozostałych liczników zerowanych przy wczytaniu oraz ich zapis i odtwarzanie.
- Konsekwencja testowa: wszystko z wariantu A, plus nowe pomiary gry ciągłej i wczytanej oraz nowe sprawdzenia dla każdego dodatkowego licznika, których jeszcze nie ma.

**Rekomendacja: wariant A.** Jest zmierzony i sprawdzony, a w zmierzonym przypadku wczytana gra zachowuje się wtedy jak gra ciągła. Wariant C wymaga pomiarów, których nie zrobiono. Wariant B zostawia znaną różnicę po wczytaniu. Zastrzeżenia: wybór A odwraca wcześniejszą decyzję o niezapisywaniu licznika, a pomiar dotyczy jednego przypadku. Nie zmierzono innych cywilizacji i przebiegów, wczytania z menu z przebudową mapy, wpływu na umowy z graczem ani wpływu licznika sąsiedztwa.

**Szczegóły:** ID R-WEB-SAVE-LOAD-ZERO-TRUST-COUNTER-IN-SAVE-DECISION-Q58. Źródło: FAKTY.md, runda 3 tematu R-WEB-SAVE-LOAD-AI-STATE-DIVERGENCE-DIAG-Q1 (kontrola końcowa PASS-WITH-NOTES). Pomiar w Chromium: Egipt, ziarno 4242, poziom Trudny, zapis w 25. turze, jedna komórka. Umowa komputerów 4 i 7, zawarta w 20. turze, ważna do 35. Komentarz w kodzie: „decyzja ABC”. Testy wariantu A: tsc; logic 213/213; tech-tree 20/0; research 33/0; unit-replace 21/21; combat 6/6; unit-power 6/0; testy zapisu i licznika zielone; nowy test zapis/odczyt licznika 8/0, bez odtwarzania licznika 7/1. Sąsiedztwo: NIE zmierzono. Umowy z graczem: NIE zmierzono. Wczytanie przez Menu→Wczytaj: NIE zmierzono.