## Naruszenia

**PROJEKT 1**
- Rekomendacja A twierdzi, że skutek przejęcia "dziś wygląda na zamierzony". FAKTY mówią wprost, że intencja nie jest nigdzie udokumentowana. To przesadna pewność i sprzeczność z własnym zdaniem "Nie wiadomo, czy ten wyjątek jest zamierzony".
- Uzasadnienie A odwołuje się do tego, co "gracze już widzą" i "czego już doświadczają". Odbioru i wyglądu w grze nie zmierzono, więc to twierdzenie spoza FAKTY.
- Wariant B nazywa stronę objętą ochroną "dawnym właścicielem" i pisze, że "mógłby się spodziewać" wojny. FAKTY podają tylko "stronę objętą ochroną", więc to dopisany fakt i domysł.
- Wariant C dopisuje "komunikat dla gracza" i "część gry odpowiedzialną za wojny i pokoje". FAKTY tego nie podają.
- Nie ma jednego jawnego zdania pytania. Całość opiera się na polu Cel.
- Pominięto, że wg FAKTY gracz jako strona wypowiadająca wojnę nie podlega limitowi. Nie zaznaczono, że dla gracza jako zdobywcy nie zmierzono nic.
- Poza tym: brak jargonu w treści, brak szacunków czasu, wszystkie warianty mają po 2 za i 2 przeciw oraz oba rodzaje konsekwencji, rekomendowany wariant jest pierwszy.

**PROJEKT 2**
- Rekomendacja B nazywa ten wariant "najmniejszą zmianą w kodzie". Wariant A ma "brak zmian w kodzie gry", więc to nieprawda i sprzeczność wewnętrzna.
- Wariant B pisze "To mała zmiana w jednym miejscu gry". To szacunek rozmiaru pracy spoza FAKTY. FAKTY mówią tylko, że wymuszona wojna jest wymuszana w jednym miejscu i że zdjęcie wyjątku przywraca limit.
- Niespójność co do strony objętej ochroną. Sytuacja mówi o "stronie, która to miasto chroniła", a dalej jest "chroniona strona". FAKTY mówią "strona objęta ochroną", czyli to jest odwrócenie lub pomieszanie ról.
- Spekulacje o odbiorze gracza, którego nie zmierzono: "gracz może uznać ją za słabszą", "gracz nie zauważy wyjątku bez czytania wiki", "dyplomacja nie zmienia się nagle". Dochodzi do tego określenie "kara za przejęcie", którego nie ma w FAKTY.
- Wariant C dopisuje "bez negocjacji". FAKTY mówią tylko "kończy się automatycznie".
- Drugi argument przeciw C ("nie zmierzono...") nie jest realnym skutkiem dla gracza, tylko luką pomiaru. Dotyczy też sytuacji z większą liczbą wojen, a limit dopuszcza jedną wojnę naturalną.
- Linia "Szczegóły (dla zespołu, nie do odpowiedzi)" ma ton meta. Odsyła też do pliku FAKTY.md i używa określenia "AI" zamiast języka gry.
- Pominięto gracza jako zdobywcę, tak samo jak w projekcie 1.
- Poza tym: jest jawne zdanie pytania, rekomendowany wariant jest pierwszy, warianty mają po 2 za i 2 przeciw, nie ma szacunków czasu.

Zwyciezca: SYNTEZA

Wybór kierunku rekomendacji: żaden projekt nie ma poprawnego uzasadnienia. Projekt 1 opiera A na domyśle o zamierzeniu, a projekt 2 opiera B na fałszywym "najmniejsza zmiana". Poniżej rekomendacja B oparta wyłącznie na FAKTY: limit jest jawną regułą gry, a ten wyjątek to jedyne miejsce, które go omija. A jest pełnoprawną alternatywą, jeśli właściciel uzna wyjątek za zamierzony. Z projektu 1 wzięto czytelny język i opis skutków. Z projektu 2 wzięto jawne zdanie pytania.

## Pytanie finalne

**R-WEB-WAR-LIMIT-REBEL-PROTECTION-DECISION-Q50**

**Pytanie:** Co ma się dziać, gdy cywilizacja komputerowa przejmie zbuntowane miasto w okresie ochrony, a już prowadzi jedną zwykłą wojnę?

**Sytuacja:** Cywilizacje komputerowe mogą prowadzić naraz jedną wojnę epoki i jedną zwykłą. Próba wypowiedzenia drugiej zwykłej wojny jest odrzucana. Jest jednak wyjątek. Jeśli inna cywilizacja przejmie zbuntowane miasto w okresie ochrony (w pomiarze 20 tur), gra sama wywołuje wojnę między zdobywcą a stroną objętą ochroną, i ta wojna omija limit. W sprawdzonym przypadku zdobywca miał przed przejęciem jedną zwykłą wojnę, a po przejęciu miał dwie naraz. Nie wiadomo, czy ten wyjątek jest zamierzony, bo nigdzie go nie opisano. Nie wiadomo też, jak często takie przejęcie zdarza się w zwykłej partii.

**Cel:** Ustalić, czy po takim przejęciu wojna ma wybuchać zawsze, czy limit wojen ma obowiązywać bez wyjątków.

**Dlaczego teraz:** Limit wojen i wojna po buncie dziś przeczą sobie. Bez decyzji nie wiadomo, czy poprawiać zachowanie gry, czy je opisać graczowi.

**B (Rekomendowane): Limit obowiązuje także przy przejęciu miasta.**
- Co zobaczy gracz: jeśli zdobywca już prowadzi zwykłą wojnę, przejęcie zbuntowanego miasta nie wywołuje nowej wojny ze stroną objętą ochroną. Zdobywca nigdy nie ma dwóch zwykłych wojen naraz. Gdy zdobywca nie prowadzi żadnej zwykłej wojny, wszystko działa jak dziś.
- Za: jedna reguła limitu bez wyjątków, bez konieczności tłumaczenia graczowi osobnego przypadku.
- Za: nie kończy żadnej z trwających wojen zdobywcy.
- Za: zmiana dotyczy tylko tej jednej ścieżki wymuszania wojny, a nie zwykłych wypowiedzeń wojny.
- Przeciw: strona objęta ochroną nie dostaje wojny, na którą mogłaby liczyć, więc skutek buntu jest w tym przypadku słabszy.
- Przeciw: zdobywca, który już z kimś walczy, przejmuje miasto bez kosztu w postaci nowej wojny.
- Konsekwencja implementacyjna: wojna wymuszona po przejęciu zbuntowanego miasta musi przechodzić przez to samo sprawdzenie limitu co zwykłe wypowiedzenie. Gdy limit jest wyczerpany, wojna nie powstaje. W pomiarze zdjęcie wyjątku przywróciło jedną wojnę i limit.
- Konsekwencja testowa: sprawdzany przypadek zmienia wynik z dwóch zwykłych wojen na jedną. Testy wojny wymuszonej po przejęciu trzeba dostosować.

**A: Wyjątek zostaje i zostaje opisany.**
- Co zobaczy gracz: przejęcie zbuntowanego miasta zawsze wywołuje wojnę ze stroną objętą ochroną, nawet gdy zdobywca już walczy. Zdobywca może wtedy mieć dwie zwykłe wojny naraz. Wyjątek zostaje opisany w pomocy i wiki.
- Za: zachowanie gry się nie zmienia.
- Za: skutek przejęcia chronionego miasta, czyli wojna, zawsze następuje.
- Przeciw: limit wojen przestaje obowiązywać w tym jednym przypadku, więc cywilizacja może mieć więcej wojen, niż zakłada reguła.
- Przeciw: intencja wyjątku nie jest udokumentowana, więc opisanie go utrwala zachowanie, które mogło być przeoczeniem.
- Konsekwencja implementacyjna: brak zmian w mechanice. Trzeba dopisać opis wyjątku w tekstach pomocy i wiki.
- Konsekwencja testowa: obecny wynik (dwie wojny naraz) zostaje zapisany w testach jako zamierzony.

**C: Wojna wybucha, a limit zostaje zachowany przez zakończenie jednej z dotychczasowych wojen zdobywcy.**
- Co zobaczy gracz: po przejęciu zawsze pojawia się wojna ze stroną objętą ochroną. Żeby zmieścić się w limicie, najstarsza zwykła wojna zdobywcy kończy się automatycznie.
- Za: skutek przejęcia (wojna) działa zawsze i jednocześnie zdobywca ma co najwyżej jedną zwykłą wojnę.
- Za: gracz widzi wyraźną konsekwencję przejęcia.
- Przeciw: wojna, która trwała, znika bez udziału gracza, co może zaskoczyć.
- Przeciw: to nowa reguła, której dziś w grze nie ma, i zmienia istniejące wojny zdobywcy.
- Konsekwencja implementacyjna: nowa reguła wyboru i automatycznego zakończenia najstarszej zwykłej wojny zdobywcy w tej jednej ścieżce. Trzeba ustalić, co zobaczy gracz po jej zakończeniu.
- Konsekwencja testowa: nowe testy wyboru wojny do zakończenia. Sprawdzany przypadek zmienia wynik na nową wojnę i zakończenie jednej dotychczasowej.

**Rekomendacja:** B. Limit jest jawną regułą gry, a ten wyjątek jest jedynym miejscem, które go omija. B przywraca jedną regułę bez wyjątków, nie kończy po cichu żadnej trwającej wojny i zmienia tylko ten jeden przypadek. Koszt to słabszy skutek buntu, gdy zdobywca już walczy. Pomiar obejmuje jedno zmierzone zdarzenie, więc skali wpływu na grę nie znamy. Jeśli właściciel uważa wyjątek za zamierzony, właściwym wyborem jest A.

Szczegóły: ID R-WEB-WAR-LIMIT-REBEL-PROTECTION-DECISION-Q50. Źródła: R-WEB-WAR-LIMIT-AI-VIOLATION-DIAG-Q1 i R-WEB-WAR-LIMIT-REBEL-PROTECTION-FORCE-Q1. Pomiar: tryb testowy mapy, tura 1, zdobywca to syntetyczna cywilizacja komputerowa, wersja po FALI 953, przyczyna "wymuszona_inna", parametr force. Potwierdzone w dwóch niezależnych przebiegach i w kontroli końcowej. Nie zmierzono: częstotliwości w zwykłej partii, wojny epoki, innych sposobów przejęcia (np. po oblężeniu), kolejnych tur po zdarzeniu, najwyższych ustawień, wyglądu i odbioru przez gracza, zachowania gdy zdobywcą jest gracz.