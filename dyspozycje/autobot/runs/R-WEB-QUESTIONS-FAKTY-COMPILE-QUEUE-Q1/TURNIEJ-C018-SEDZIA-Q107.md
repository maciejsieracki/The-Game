## Naruszenia

**PROJEKT 1**
1. "Dlaczego teraz": "Zmiana już działa w wersji roboczej", "w kolejnej rundzie" i "Każdy dzień bez decyzji oznacza, że gracz ogląda bitwy, w których rozbite jednostki giną". Tego nie ma w FAKTY. FAKTY mówi o kandydacie bitewnym, a nie o działającej wersji roboczej. Gra ręczna z graczem nie była mierzona, więc nie wiadomo, co gracz ogląda. Wymyślona pilność i sugestia, że problem został odtworzony w grze.
2. Wariant B, "Przeciw": "w jednym zestawie z trzech przypadków pokonani wszyscy zginęli". Takiej liczby nie ma w FAKTY. Pomiary to 6 z 7 pomiarów w układzie 2:1 oraz 0 z 36 w konnicy, a nie "1 z 3". Wymyślona liczba.
3. Wariant A, "Za": "częstsze przeżycia przegranych ograniczają zjawisko, w którym cała przegrana armia znika po jednej wygranej walce". Brak w FAKTY, nie zmierzono. Argument dubluje poprzedni punkt.
4. Rozbieżność z pomiarem długości bitew. Sytuacja słusznie podaje, że po zmianie (rozbici giną) bitwy są dłuższe o 1–5 rund w 3 z 5 układów. Wariant B (rozbici giną) jest jednak opisany jako "bitwy krótsze", a wariant A jako dłuższe. To przeczy zmierzonemu kierunkowi.
5. Rekomendacja: "koszt, czyli słabszy pościg i dłuższe bitwy, jest policzony w pomiarach". Przesadna pewność. Zmierzono stan przed zmianą i po niej, a wariantu z opóźnionym pościgiem nie zmierzono.
6. Rekomendacja: "obecna wersja ... nie spełnia tej reguły". Za mocne. Reguła pościgu z wcześniejszej decyzji właściciela została celowo zachowana, więc to konflikt dwóch reguł, a nie złamanie jednej.
7. Konsekwencje testowe: "testy ... które dziś oczekują śmierci rozbitych", "wystarczy ... opisać w dokumentacji zasad". FAKTY nie mówi, jakie sprawdziany co zakładają. To wymyślone twierdzenie i odrobina meta-uwagi o dokumentacji.
8. Nieuwzględniony niewielki efekt w układzie rzymsko-greckim (75,3 z 84 przed zmianą, 71,7 po zmianie). Obraz zmierzonego zakresu jest jednostronny.
9. Wynik w Sytuacji ("w 1 z 7 przypadków dwie uciekły") upraszcza FAKTY. Tam dwóch rozbitych dobiegło do krawędzi pola bitwy. Drobne.
Pozytywy: etykiety warianty A/B są zamienione względem FAKTY, ale rekomendowany jest pierwszy, więc nie jest to błąd. Liczby 10,7/36 i 0/36 są poprawne.

**PROJEKT 2**
1. "20 hopliticznych oddziałów rzymskich przeciw 10". FAKTY podaje 20 Hastati. "Hoplitów" nie ma w FAKTY, a hoplici to jednostki greckie. Wymyślone i sprzeczne z własnym "Szczegóły" w tym samym projekcie.
2. Sytuacja: "Dotąd rozbite jednostki często uciekały i przeżywały", "giną znacznie częściej", "gracz widzi". Przesadna pewność. FAKTY mówi "część rozbitych uciekała". W układzie rzymsko-greckim różnica jest mała (75,3 z 84 przed, 71,7 po), a duża tylko w konnicy i w układzie 2:1. Nie mierzono gry ręcznej, więc "gracz widzi" sugeruje odtworzenie problemu w grze.
3. Wariant A, "Za": "mniej czasu schodzi na ciągnące się pościgi" i "bitwy bardziej rozstrzygające, a krótsze". Sprzeczne z pomiarem. Po zmianie, czyli przy wariancie A, bitwy są dłuższe o 1–5 rund w 3 z 5 układów. Wariant B jako "dłuższe" jest zgodny z FAKTY, ale wymaga zaznaczenia, że nie zmierzono ile.
4. Warianty A i B: wycofanie jako rozwiązanie ("odwrót", "gracz traci oddziały, które mógłby odzyskać", "Wycofanie się z walki przestaje być ratunkiem", "wycofanie znów daje sens"). FAKTY dotyczy automatycznej ucieczki rozbitych, a nie odwrotu zleconego przez gracza. Wymyślone i myli dwa różne mechanizmy.
5. Wariant B, "Przeciw": "ucieczka może wyglądać nielogicznie, gdy zwycięzca stoi tuż obok". Brak w FAKTY, domysł podany jako fakt.
6. Rekomendacja: "nie wymaga zmian w kodzie ani w pomiarach przed wdrożeniem". Przesadna pewność i sprzeczność wewnętrzna. Sam projekt przyznaje, że brakuje pomiarów ręcznych i przy murach także dla A. Ponadto "zasadę, którą właściciel już przyjął" to trzecia osoba w tekście do właściciela.
7. Konsekwencja testowa B: "Konieczny jest nowy pomiar w sterowaniu ręcznym i przy murach". Dotyczy obu wariantów jednakowo, więc nie różnicuje wyboru, a "konieczny" jest wymyślone.
8. Rekomendacja warunkowa na końcu ("Jeśli najważniejsze jest ... wybierz B") rozmywa jedną rekomendację.
Pozytywy: etykiety A/B zgodne z FAKTY, rekomendowany wariant pierwszy, zakres niezmierzonych spraw podany poprawnie, zasady pytania (bez nazw plików w treści) w większości zachowane.

Wspólne dla obu: FAKTY mówi o "3 ziarnach" oraz o "6 z 7 ziaren". Liczba 7 pomiarów nie jest wyjaśniona. Oba projekty podają je bez zastrzeżenia, a finalne pytanie mówi ostrożnie "w 6 z 7 pomiarów".

Zwycięzca: SYNTEZA
(Podstawą jest struktura Projektu 2 i zgodne z FAKTY etykiety A/B, plus precyzja liczb z Projektu 1. Usunięte są wszystkie wymyślone twierdzenia i przesadna pewność z obu.)

## Pytanie finalne

## Pytanie do właściciela: R-WEB-BATTLE-ROUTED-UNITS-FATE-DECISION-Q107

**Temat:** Co dzieje się z jednostkami, które w walce wręcz przegrały i zostały rozbite.

**Sytuacja.** Według Twojej reguły jednostki w walce wręcz walczą ze sobą, aż jedna zginie albo zostanie rozbita, a rozbita ucieka. Wyjątkiem są jednostki rzymskie (Hastati, Evocati, Triari), które mogą odskakiwać. Przygotowana zmiana zblokowania walki zachowuje wcześniej przyjętą regułę, że wokół rozbitej jednostki są zwycięzcy, którzy ją doganiają. W pomiarach automatycznych bitew (maksymalna szybkość, współczynnik trudności 1,05, trzy powtórzenia na układ) wyszło to tak:
- Przy przewadze dwóch do jednego w walce wręcz (20 Hastati przeciw 10) w 6 z 7 pomiarów żaden rozbity oddział nie dobiegł do swojej krawędzi pola bitwy ani nie uciekł dalej. Wszyscy zginęli. W 1 z 7 pomiarów dwóch rozbitych dobiegło do krawędzi.
- W układzie z konnicą po stronie atakującego przed zmianą przeżywało około 11 z 36 jednostek, po zmianie żadna.
- W bitwie Rzymian z Grekami zmiana jest mała: po stronie obrońcy przeżywało 75,3 z 84 jednostek przed zmianą i 71,7 z 84 po niej.
- Bitwy są dłuższe o 1–5 rund w 3 z 5 układów.

**Nie zmierzono:** gry ręcznej z prawdziwym graczem przez całą bitwę, bitew przy murach i oblężeniu, więcej niż trzech powtórzeń na układ, tego, jak gracze odbiorą częstsze ginięcie rozbitych.

**Cel.** Ustalić, czy rozbita jednostka w walce wręcz ma zwykle ginąć, czy mieć szansę na ucieczkę.

**Dlaczego teraz.** Przygotowana zmiana zblokowania walki wprowadza ten skutek, więc los rozbitych trzeba rozstrzygnąć, zanim zmiana pójdzie dalej.

**Wariant A (Rekomendowane): rozbita jednostka w walce wręcz zwykle ginie, bo zwycięzcy ją doganiają.**
- Co zobaczy gracz: pokonani w walce wręcz zwykle giną, a po stronie przegranej zostaje niewielu ocalałych. Bitwy zostają takie jak w zmierzonej wersji, czyli w 3 z 5 układów o 1–5 rund dłuższe niż przed zmianą.
- Za: zostaje wcześniej przyjęta reguła doganiania, więc przewaga zwycięzcy ma realny skutek.
- Za: bitwy kończą się wyraźniej, a skutki tego wariantu są już zmierzone.
- Przeciw: ucieczka rozbitych, która wcześniej się zdarzała, prawie znika. W 6 z 7 pomiarów nikt nie uciekł, a w układzie z konnicą z 36 jednostek nie przeżyła żadna.
- Przeciw: rozbicie w praktyce oznacza śmierć, choć reguła mówi, że rozbity ucieka. Jak gracz to odbierze, nie sprawdzono.
- Konsekwencja implementacyjna: nic nie trzeba zmieniać w zachowaniu jednostek. Zostaje obecny sposób doganiania, a decyzję trzeba tylko zapisać w opisie zasad.
- Konsekwencja testowa: dotychczasowe pomiary zostają punktem odniesienia. Brakuje pomiarów w grze ręcznej i przy murach (nie zmierzono, dotyczy obu wariantów).

**Wariant B: rozbita jednostka ma szansę na ucieczkę.**
- Co zobaczy gracz: zwycięzcy nie dobijają rozbitej jednostki od razu, tylko ona zdąży odbiec, na przykład o jeden ruch przewagi. Po stronie przegranej zostaje więcej ocalałych, bitwy mogą być dłuższe (nie zmierzono, o ile).
- Za: bliżej tego, jak gra działała przed zmianą. Przed zmianą w układzie z konnicą przeżywało około 11 z 36 jednostek.
- Za: zgodne z regułą, że rozbity ucieka, więc mniej zaskoczeń.
- Przeciw: słabnie wcześniej przyjęta reguła doganiania, więc zwycięzca gorzej wykorzystuje przewagę.
- Przeciw: bitwy mogą być jeszcze dłuższe, a ile, nie zmierzono.
- Konsekwencja implementacyjna: trzeba dodać opóźnienie doganiania dla rozbitych jednostek w walce wręcz i ustalić, ile przewagi ruchu dostają uciekający. Zmienia się zachowanie zwycięzców wobec rozbitych, a nie zasady samej walki.
- Konsekwencja testowa: pomiary długości bitew i liczby ocalałych trzeba powtórzyć w tych samych układach. Jeśli jakieś sprawdziany zakładają ginięcie rozbitych, trzeba je zmienić (nie sprawdzono, które). Pomiary w grze ręcznej i przy murach nadal brakują.

**Rekomendacja: wariant A.** Zachowuje wcześniej przyjętą regułę doganiania i nie wymaga zmian zachowania jednostek. Efekt zmiany jest nierówny: bardzo duży w układzie z konnicą i w układzie dwa do jednego, ale mały w bitwie Rzymian z Grekami, więc nie widać pilnej potrzeby cofania reguły. Wnioski dotyczą tylko zmierzonego zakresu, bo gry ręcznej i bitew przy murach nie mierzono dla żadnego z wariantów. Jeśli dla Ciebie ważniejsze jest, aby pokonani realnie ratowali się ucieczką, wybierz B.

**Szczegóły:** źródło: `dyspozycje/autobot/runs/R-WEB-QUESTIONS-FAKTY-COMPILE-QUEUE-Q1/FAKTY-Q107-uciekinierzy-po-zwarciu.md`; kandydat z `R-WEB-BATTLE-ENGAGEMENT-LOCK-RANGED-CORE-Q1` (`refs/keep/BATLOCK-r3-fc` 117131fdc, kandydat 17743c20e).

**Odpowiedź wymagana:** litera A albo B dla pełnego ID R-WEB-BATTLE-ROUTED-UNITS-FATE-DECISION-Q107.