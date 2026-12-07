## Naruszenia

**PROJEKT 1**
- Meta-uwaga o procesie na początku tekstu (przyznanie się do wywołania zakazanego narzędzia send_later). Narusza zasadę "bez meta-uwag o procesie, plikach czy środowisku". Do usunięcia.
- Mechanizmy i fakty spoza FAKTY (wymyślone):
  - Wariant B: "może uderzyć i wycofać się, zanim zostanie zablokowana" (FAKTY nie opisują mechaniki odskoku konnicy).
  - Wariant B: "zachowuje obecny wynik walki konnicy, który gracze już znają".
  - Wariant B: "konnica odskakująca może wycofywać się z walki, która według nowej zasady miała się kończyć zwarciem".
  - Wariant B: "określić, jak wygląda jej odskok po uderzeniu w zwarciu".
  - Wariant B: "Nie przepada w pierwszym ciosie" (niezrozumiałe i bez pokrycia).
  - Wariant A: "Mniej miejsc do utrzymania w grze".
  - Wariant A: "Szarża konnicy przestaje być silna przeciw utrzymanej linii" (FAKTY nie podają, kim jest przeciwnik).
  - Wariant A: "Szarża może wydawać się bezużyteczna".
  - Wariant A, konsekwencja implementacyjna: "trzeba potwierdzić, że reguła działa dla konnicy we wszystkich miejscach, gdzie się zwiera".
  - Wariant A, konsekwencja testowa: "testy i pomiary konnicy w zwarciu zakładają obecnie wynik z tego wariantu".
  - Wariant B, konsekwencja testowa: "pomiar konnicy zostaje w obecnym stanie jako punkt odniesienia".
- Przesadna pewność w zdaniu "Pomiar pokazuje spójny kierunek w trzech powtórkach": przed zmianą wyniki były mieszane (d, a, a), a spójne jest tylko "po" (d, d, d).
- "Reguła zblokowania jest już wdrożona". FAKTY mówią o kandydacie (PASS-WITH-NOTES), nie o wdrożeniu.
- Poprawne: liczby (około 11 / 0, około 5 / około 11, 31 → 36 rund, d/a/a → d/d/d) są wierne FAKTY. Projekt nie twierdzi, że problem zgłoszony przez właściciela został odtworzony. Brak szacunków czasu pracy.

**PROJEKT 2**
- Mechanizmy i fakty spoza FAKTY (wymyślone):
  - Wariant A: "Atakowanie konnicą przestaje się opłacać w starciu z piechotą" (FAKTY nie mówią o przeciwniku, a pomiar to jeden zestaw).
  - Wariant A: "konnica nie przełamuje zwarcia, więc gra jest bardziej przewidywalna".
  - Wariant A, konsekwencja testowa: "testy zasady zwarcia zostają bez zmian".
  - Wariant B, konsekwencja testowa: "zaktualizować testy listy wyjątków".
- Rekomendacja dopisuje rozwiązanie spoza wariantów ("korektę siły konnicy najlepiej zrobić osobno") i zakłada, że może być "potrzebna późniejsza korekta siły konnicy". To wychodzi poza dwa dozwolone warianty.
- Przesadna pewność w czasie teraźniejszym: "Dziś atakujący wygrywa dwie z trzech walk". Zmierzono tylko 3 losowania, więc poprawnie: "w pomiarze sprzed zmiany wygrał w dwóch z trzech".
- "Zasada zwarcia jest gotowa do wdrożenia" ma nieco więcej pewności niż FAKTY (kandydat po FC z uwagami).
- Wariant B: nie zaznacza, że skuteczność "jak dziś" pochodzi z pomiaru sprzed zmiany, a wariant B jako taki nie był mierzony.
- Poprawne: liczby (10,7 → 0 z 36; 5,0 → 11,3 z 36; 31 → 36 rund; d, d, d) są wierne FAKTY. Brak meta-uwag o procesie. Brak szacunków czasu pracy. Brak twierdzenia o odtworzeniu zgłoszenia właściciela. Struktura jest kompletna (po 2 za i 2 przeciw, rekomendacja pierwsza). Sekcja "Czego nie zmierzono" jest poprawna.

Zwycięzca: SYNTEZA

Podstawą jest struktura i zestawienie przed/po z Projektu 2 (czytelniejsze, bez meta-uwagi). Z Projektu 1 wzięto uczciwy podział na "Co pokazały pomiary". Usunięto oba zestawy wymyślonych mechanizmów, a rekomendację ograniczono do dwóch wariantów.

## Pytanie finalne

## R-WEB-BATTLE-CAVALRY-HIT-AND-RUN-DECISION-Q108

**Sytuacja:** Według Twojej reguły zwarcia każda jednostka, która wejdzie w walkę wręcz, zostaje zablokowana, aż zginie albo zostanie rozbita. Wyjątek mają tylko Hastati, Evocati i Triari, które po ciosie odskakują. Konnica atakująca w zwarciu przestaje więc robić "uderz i odskocz" i stoi w walce jak piechota.

**Co pokazał pomiar** (jeden zestaw z konnicą, bitwa automatyczna, maksymalna szybkość, trudność 1,05, trzy różne losowania):
- Przed zmianą wygrywali kolejno: obrońca, atakujący, atakujący. Po zmianie obrońca wygrał wszystkie trzy walki.
- Z 36 jednostek konnicy atakującej przeżywało średnio 10,7, a po zmianie 0.
- Po stronie obrońcy ocalało średnio 5,0 z 36 przed zmianą i 11,3 z 36 po zmianie.
- Bitwa trwała średnio 31 rund przed zmianą i 36 po zmianie.

**Cel:** Ustalić, czy konnica w zwarciu ma nadal móc uderzyć i odskoczyć, czy ma być zablokowana tak samo jak piechota.

**Dlaczego teraz:** Reguła zwarcia zmienia wynik walk z konnicą w zmierzonym zestawie. Bez Twojej decyzji nie wiadomo, czy to zamierzony skutek, czy konnica ma być wyjątkiem.

**Wariant A (Rekomendowane): konnica w zwarciu jest zablokowana jak piechota.**
- Co zobaczy gracz: konnica, która wejdzie w zwarcie, zostaje w nim do końca i nie wycofuje się po ciosie. W zmierzonym zestawie konnica atakująca przegrywa (obrońca wygrał 3 walki z 3).
- Za: zasada jest jedna dla wszystkich jednostek poza Rzymianami, zgodna z tym, jak ją opisałeś, i łatwa do wytłumaczenia graczowi.
- Za: nie dochodzi nowy wyjątek, więc lista wyjątków zostaje krótka (trzy rzymskie jednostki).
- Przeciw: w zmierzonym zestawie konnica atakująca traci praktycznie całą skuteczność (0 z 36 ocalałych).
- Przeciw: bitwy z konnicą trwają dłużej (36 rund zamiast 31). Pomiar obejmuje tylko jeden zestaw, więc skutek w innych starciach jest nie zmierzony.
- Konsekwencja implementacyjna: nic nowego do napisania ponad obecną regułę zwarcia. Konnica zwarciowa nie dostaje wyjątku.
- Konsekwencja testowa: wyniki zmierzonego zestawu konnicy (zwycięzcy, ocalali, długość bitwy) trzeba zapisać jako nowy punkt odniesienia.

**Wariant B: konnica w zwarciu też jest wyjątkiem i zachowuje "uderz i odskocz".**
- Co zobaczy gracz: konnica atakująca zachowuje skuteczność, jaką miała przed zmianą (w pomiarze atakujący wygrał dwie walki z trzech).
- Za: konnica pozostaje silną jednostką uderzeniową.
- Za: zmiana jest najmniejsza dla walk z konnicą, które gracz już zna.
- Przeciw: reguła przestaje być jednolita, a dochodzi drugi wyjątek obok Rzymian. Zmienia się zasada, którą opisałeś jako "poza Rzymianami nikt".
- Przeciw: gracz musi zapamiętać, że jedne jednostki mogą uciec ze zwarcia, a inne nie. Ten wariant nie był osobno zmierzony, bo użyto wyniku sprzed zmiany.
- Konsekwencja implementacyjna: trzeba dopisać konnicę zwarciową do wyjątków obok Hastati, Evocati i Triari oraz zmienić opis reguły, w którym dziś wyjątek mają tylko Rzymianie.
- Konsekwencja testowa: sprawdzanie reguły zwarcia trzeba rozszerzyć o nowy wyjątek, a pomiar konnicy powtórzyć dla tego wariantu (nie zmierzono).

**Czego nie zmierzono:** inne zestawy z konnicą (inne składy, inne mapy, wiele jednostek konnych), bitwy z dużą liczbą jednostek, tryb ręczny. Pomiar obejmuje jeden zestaw i trzy losowania. Konnica łucznicza i rydwany mają osobne reguły i nie są objęte tym pytaniem.

**Rekomendacja: wariant A.** Zachowuje jedną, prostą regułę zwarcia zgodną z tym, jak ją sam opisałeś, bez dokładania wyjątków. Cena jest wyraźna: w zmierzonym zestawie konnica atakująca przestaje wygrywać. Ten wynik dotyczy jednego zestawu i trzech losowań, więc nie należy go uogólniać na wszystkie bitwy z konnicą.

Szczegóły: temat R-WEB-BATTLE-CAVALRY-HIT-AND-RUN-DECISION-Q108; źródło faktów dyspozycje/autobot/runs/R-WEB-QUESTIONS-FAKTY-COMPILE-QUEUE-Q1/FAKTY-Q108-konnica-uderz-i-odskocz.md; pomiar z badania R-WEB-BATTLE-ENGAGEMENT-LOCK-RANGED-CORE-Q1 (kandydat 17743c20e, odniesienie refs/keep/BATLOCK-r3-fc 117131fdc).