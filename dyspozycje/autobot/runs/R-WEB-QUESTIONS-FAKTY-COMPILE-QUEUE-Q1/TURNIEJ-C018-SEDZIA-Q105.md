## Naruszenia

**PROJEKT 1**
- Meta-uwagi o procesie w linii Szczegoly: "Pytanie nie zawiera nazw plikow ani testow. Projekt 1 nie uruchamiał żadnych zadań ani zmian w repo." To naruszenie zasady 3 (zakaz meta-uwag o procesie i srodowisku).
- Wariant C, "Przeciw": "luka... łatwa do przeoczenia przy kolejnych zmianach" to teza spoza FAKTY (domysl, nie fakt).
- Zargon w tresci pytania: "wersja kandydacka" i "wersja robocza" to terminy wewnetrzne. Lepiej opisac po ludzku, np. "jeszcze nie wdrozona do wersji roboczej gry".
- Zgodnosc z FAKTY poza tym poprawna. Liczby i status sa wierne: 50% flanka, kandydat jeszcze nie na ROBOCZEJ, pole puste, wartosc dzisiejsza nie ustalona, straty nie zmierzone. Nie twierdzi, ze problem zostal odtworzony. Nie podaje czasu pracy. Rekomendacja A jest pierwsza z dopiskiem. Kazdy wariant ma co najmniej 2 za i 2 przeciw oraz konsekwencje implementacyjna i testowa.

**PROJEKT 2**
- Przesadna pewnosc / teza spoza FAKTY: "Jedyną luką w tych sześciu jednostkach jest brak kary od tyłu." FAKTY tego nie mowia, bo nie zbadano innych pol.
- Przeklamanie statusu: "Kara z boku jest już gotowa" i "Ta część jest zaplanowana". FAKTY mowia, ze to kandydat, jeszcze nie na ROBOCZEJ. Zwykle slowo "gotowa" sugeruje wdrozenie.
- Wymyslony argument: wariant B "Za: łatwiej to wytłumaczyć graczowi". Nie ma tego w FAKTY.
- Bezsensowna fraza: "jedna zasada dla wszystkich kierunków z tej samej strony".
- Wariant C, "Przeciw": "może zaskoczyć przy kolejnych zmianach" to domysl spoza FAKTY. W rekomendacji "C zostawia lukę bez wyraźnego powodu" to ocena bez oparcia w FAKTY.
- Struktura niedokladna: blok "Co gracz zobaczy przy każdym kierunku ataku" poprzedza Sytuacje, a opis wariantow jest wplatany w pierwsze zdanie, nie w wyrazne punkty.
- W linii "Szczegoly" scieżki i SHA sa dopuszczalne. Nie twierdzi, ze problem zostal odtworzony. Nie podaje czasu pracy.

Zwyciezca: SYNTEZA (baza Projekt 1: pelniejsza i dokladniejsza wzgledem FAKTY, ze zmianami: usuniete meta-uwagi i domysly, status flanki opisany po ludzku)

## Pytanie finalne

### R-WEB-BATTLE-REAR-PENALTY-SIX-UNITS-DECISION-Q105 · Ile obrony tracą te sześć jednostek, gdy wróg uderza z tyłu?

**Sytuacja:** Zwiadowca, galera, taran, taran okuty, katapulta i wieża oblężnicza mają już wpisane 50% kary obrony przy ataku z boku, zgodnie z Twoją wcześniejszą decyzją. Ta zmiana czeka jeszcze na wdrożenie do wersji roboczej gry. Przy ataku z tyłu te same sześć jednostek nie ma wpisanej żadnej kary, a pozostałe jednostki mają ją wpisaną liczbą. Nie ustalono, ile obrony gra odejmuje tym sześciu jednostkom w ataku z tyłu. Nie zmierzono też, jak duże są straty w takiej walce.

**Cel:** Ustalić, ile obrony tracą te sześć jednostek, gdy zaatakuje je wróg z tyłu.

**Dlaczego teraz:** Kara z boku jest już przygotowana. Bez tej decyzji puste pole kary z tyłu zostaje w zapisie tych jednostek.

**Warianty:**

**A. (Rekomendowane) Sześć jednostek dostaje z tyłu jawnie wpisaną karę, równą temu, co gra stosuje dziś.**
- Co zobaczy gracz: bitwy z atakiem z tyłu wyglądają tak samo jak dziś.
- Za: nic się nie zmienia w walce, więc nie ma ryzyka nowych błędów w balansie.
- Za: zapis jednostek staje się jednoznaczny i nie zależy od pustego pola.
- Przeciw: nie rozstrzyga, czy dzisiejsza wartość jest dobra dla gry. Jeśli jest zła, zostaje.
- Przeciw: wymaga najpierw sprawdzenia dzisiejszej wartości, której jeszcze nie ustalono.
- Konsekwencja implementacyjna: po ustaleniu dzisiejszej kary wpisać ją przy każdej z sześciu jednostek; zasady walki bez zmian.
- Konsekwencja testowa: sprawdzenia kar z tyłu dla tych sześciu jednostek dostają jawne oczekiwane wartości; wyniki bitew bez zmian.

**B. Sześć jednostek dostaje z tyłu karę 50%, tak jak z boku.**
- Co zobaczy gracz: ataki z tyłu na te jednostki mogą dawać inne straty niż dziś. Skala zmiany zależy od dzisiejszej wartości, której nie ustalono, i nie została zmierzona.
- Za: jedna spójna zasada dla ataku z boku i z tyłu.
- Za: zapis jednostek jest jednoznaczny i nie zależy od pustego pola.
- Przeciw: może zmienić wyniki bitew z atakiem z tyłu, czego gracz się nie spodziewa.
- Przeciw: bez pomiaru nie wiadomo, czy to wzmocni, czy osłabi te jednostki.
- Konsekwencja implementacyjna: wpisać 50% kary z tyłu przy sześciu jednostkach; zasady walki bez zmian.
- Konsekwencja testowa: oczekiwane wartości dla tych jednostek trzeba zaktualizować, a przed wdrożeniem zmierzyć straty w bitwach z atakiem z tyłu (dziś nie zmierzono).

**C. Zostaje jak jest: puste pole.**
- Co zobaczy gracz: bez zmian w grze.
- Za: zero ryzyka zmian w grze teraz.
- Za: nie wymaga decyzji o liczbach ani pomiarów.
- Przeciw: w zapisie jednostek zostaje puste pole, w odróżnieniu od pozostałych jednostek.
- Przeciw: nie ustalono, jak gra traktuje puste pole przy ataku z tyłu, więc nie wiadomo, czego się spodziewać.
- Konsekwencja implementacyjna: brak zmian.
- Konsekwencja testowa: brak zmian; ta kara pozostaje bez sprawdzenia.

**Rekomendacja: A.** Nie zmienia tego, co gracz widzi w walce, a robi porządek w zapisie jednostek. Jeśli po sprawdzeniu okaże się, że dzisiejsza kara z tyłu jest nieodpowiednia, to osobna decyzja o balansie (wariant B), którą lepiej podjąć po pomiarze strat. Pomiary dotyczą tylko tego zakresu, który został zmierzony; strat w bitwach z atakiem z tyłu nie zmierzono.

Szczegóły: dyspozycje/autobot/runs/R-WEB-QUESTIONS-FAKTY-COMPILE-QUEUE-Q1/FAKTY-Q105-kara-z-tylu-szesc-jednostek.md; kandydat FLANK6-r1-fc (feef2bcf9), jeszcze nie na ROBOCZEJ; pole kary z tyłu puste w danych sześciu jednostek; wartość przyjmowana przez kod dla pustego pola nie ustalona.