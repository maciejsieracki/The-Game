## Projekt B — oś: minimalne ryzyko dla równowagi gry i najmniej pracy

### Ustalenia z kodu (fakty, nie zgadywanie)

1. **Sojusz gracz↔komputer** wymaga dziś Zaufania ≥ 90 i Relacji ≥ 130 (`gra/data/diplomacy.json`: `progSojuszZaufanie`, `progSojuszRelacja`; `allianceCoreMet` w `diplomacy.ts` ~l.682). Komputer proponuje sojusz, gdy jego gotowość ≥ 0,6 (`PROG_SOJUSZ`, `ai.ts` l.6351), przeskalowana aktywnością dyplomacji. Ta aktywność to 0,8 na Łatwym, 1,0 na Normalnym, 1,25 na Trudnym (`gra/data/ai-params.json`, `trudnosc_poziom1/2/3_dyplomacja_aktywnosc`; `ai.ts` l.7467-7469). Funkcja `allianceCoreMet` ma już parametr ulgi `zaufanieEase`, więc obniżenie progu Zaufania nie wymaga nowego mechanizmu.
2. **„Wspólny wróg” działa dziś słabo.** Daje tylko +1 Zaufania na turę (`wspolnyWrog_zaufanie_perTura`, `diplomacy.ts` l.156 i l.1822), liczone przez `diploSharedEnemyOrBarbarianCoop` (`main.ts` l.12407). Obie strony muszą być w wojnie z tą samą nie-barbarzyńską cywilizacją albo walczyć wspólnie z barbarzyńcami. Z parametrów `wspolnyWrogNawiazanie_zaufanie` (+5) i `wspolnyWrogAkceptacja_respekt` (+10) korzysta tylko jeden wariant propozycji w `diplomacy.ts` (~l.952). Nie rozwiązuje to progu 90/130.
3. **Pamięci „walczyliśmy z tym samym wrogiem w przeszłości” NIE MA.** Sprawdza się wyłącznie bieżący stan wojny. W kodzie są tylko podobne okna czasowe: odwet 10 tur (`wiarygodnoscOdwetOknoTur`) i bez wojny 30 tur (`wiarygodnoscP4OknoBezWojnyTur`).
4. **Sojusze AI↔AI między wielkimi cywilizacjami praktycznie nie istnieją.** Komentarz w `main.ts` ~l.24364 mówi wprost: „dyplomacja AI↔AI dziś NIE ISTNIEJE poza gracz↔AI”. Jedyny wyjątek to siostrzane sojusze klastrów miast-państw (`formSisterAlliancesIfThreatened`, l.24385). Dla AI↔AI istnieją tylko prośby o pokój i zmęczenie wojną (`tickAiAiPeaceRequests` l.38942, `tickAiAiWarWeariness` l.39020). To oznacza dużą pracę: Q114 w wariantach „między komputerami” wymaga nowej warstwy dyplomacji AI↔AI. Wojny dokładane sojusznikom obsługuje już `alliance-war-obligation.ts` (`shouldHonorAllianceWarObligation`, l.39).
5. **Koalicji przeciw graczowi NIE MA.** Przy zerowym Zaufaniu silniejsza strona wypowiada wojnę sama (`processDiploCrisisQueue`, `main.ts` l.12451). Słabsza strona nic nie robi; „nóż w plecy” słabszej AI to osobne zlecenie (R-WEB-DIPLO-ZERO-TRUST-WEAKER-AI-KNIFE-IN-BACK-Q1). Kod nie ma żadnego mechanizmu, w którym dwie AI wrogie graczowi zawiązują sojusz i atakują razem.
6. **NIE ZMIERZONO:** jak często AI↔AI zawierają sojusze w pełnych partiach (zadanie #433), ile wojen AI↔AI trwa „wiecznie” i jak często dwie AI jednocześnie mają zerowe Zaufanie do gracza. Liczb (tury, progi) nie podaję, bo nie ma pomiaru. Poniżej używam tylko liczb już istniejących w grze.

Numeracja Q114–Q116 stoi wolna: ostatnie ECHO to Q113.

---

## Q114 · Wróg mojego wroga: kto z kim łatwiej zawiera sojusz i jaki

**Sytuacja.** Dwie cywilizacje walczą z tą samą trzecią, a mimo to rzadko się sprzymierzają. Dziś wspólny wróg daje tylko drobny stały przyrost zaufania (po jednym punkcie na turę). Komputery między sobą prawie wcale nie zawierają sojuszy, więc kampanie przeciw wspólnemu wrogowi nie łączą się w sojusz.

**Cel.** Żeby wspólna wojna realnie zbliżała cywilizacje i wojny nie były wiecznie „każdy na każdego”.

**Dlaczego teraz.** Jest to fundament dla Q115 i Q116. Bez decyzji, KTO może zawierać takie sojusze, nie da się zaprojektować reszty.

**Pytanie.** Co ma się stać, gdy dwie cywilizacje walczą z tym samym przeciwnikiem?

**A (Rekomendowane): Dla Ciebie łatwiejszy sojusz, a komputery między sobą dostają tylko lekki, obronny wariant.**
- Gracz: komputer, który walczy z tym samym wrogiem co Ty, zgodzi się na sojusz z Tobą przy niższym wymaganym zaufaniu, dopóki wspólna wojna trwa. Zobaczysz, że komputer sam proponuje Ci sojusz w czasie wspólnej wojny.
- Komputer–komputer: dwa komputery w wojnie z tym samym wrogiem mogą zawrzeć sojusz obronny, nie pełny. Ten obowiązuje tylko w obronie i nie wciąga w cudze wojny zaczepne (do potwierdzenia przy implementacji, jak dokładnie sojusz obronny wciąga w wojnę).
- Za: najmniej zmian w balansie, bo większość trudnego sojuszu zostaje bez zmian; przez sojusz obronny wojny rozprzestrzeniają się wolniej; Ty widzisz natychmiastową zmianę.
- Przeciw: sojusz komputer–komputer jest nowym mechanizmem, więc trzeba go dopisać; sojusze obronne są mniej widowiskowe niż pełne; część Twojej prośby („częściej sojusze”) spełniona ostrożnie.
- Implementacja: dla gracza ulga w progu Zaufania w istniejącej funkcji sprawdzającej sojusz (mała zmiana, jedna parametryczna wartość); dla komputerów nowy, prosty tik dyplomacji AI↔AI oparty na istniejącym ruchu sojuszy siostrzanych. Praca średnia (kilka plików: dyplomacja, AI, tik).
- Testy: nowy zestaw testów dyplomacji; pomiar wyników partii (liczba sojuszy AI↔AI na 60 tur, #433); testy sojuszy gracz↔AI zmienią się nieznacznie.

**B: Pełny sojusz, tak jak dziś, tylko łatwiejszy, także między komputerami.**
- Gracz zobaczy częste sojusze pełne, które wciągają do wojen; komputery będą ciągnęły się nawzajem do kolejnych konfliktów.
- Za: najsilniejszy efekt „sojuszy zamiast wiecznych wojen”; spójne z dzisiejszymi zasadami.
- Przeciw: pełny sojusz łączy w jedną wojnę wszystkich, więc wojny mogą się rozlewać i stać się większe, a nie krótsze; największe ryzyko dla balansu; wymaga najwięcej pracy.
- Implementacja: ulga w progu, nowa warstwa AI↔AI i przeliczenie obowiązku dołączania do wojen. Praca duża.
- Testy: zmieniają się testy obowiązku wojny sojuszniczej i pomiary partii; pełne pomiary balansu na trzech poziomach trudności.

**C: Zmiana tylko dla Ciebie, komputery między sobą bez zmian.**
- Ty łatwiej zawierasz sojusz z komputerem walczącym z tym samym wrogiem. Komputery dalej się nie sprzymierzają same.
- Za: najmniej pracy i praktycznie zero ryzyka dla balansu; łatwe do cofnięcia.
- Przeciw: nie spełnia prośby „cywilizacje między sobą”; wojny komputer–komputer dalej będą „wieczne”.
- Implementacja: tylko ulga w progu sojuszu i jej parametr. Praca mała.
- Testy: kilka testów progu sojuszu gracz↔AI.

**Rekomendacja: A.** Zmienia to, co widzisz (komputery proponują Ci sojusze), i daje komputerom kontakt sojuszniczy bez rozszerzania wojen. B jest zbyt ryzykowne bez pomiaru, C nie realizuje części „między sobą”.

Szczegóły: gra/src/game/diplomacy.ts (`allianceCoreMet`), gra/src/game/ai.ts (l.7454-7469), gra/src/game/alliance-war-obligation.ts, main.ts (`diploSharedEnemyOrBarbarianCoop` l.12407, `formSisterAlliancesIfThreatened` l.24385); parametry: gra/data/diplomacy.json.

---

## Q115 · Pamięć wspólnej wojny: czy „walczyła” też się liczy i jak długo

**Sytuacja.** Dziś liczy się tylko wojna, która trwa w tej chwili. Jeśli dwie cywilizacje razem pobiły wroga i wojna się skończyła, następnego dnia nic z tego nie zostaje.

**Cel.** Żeby wspólna walka tworzyła więź, która nie znika natychmiast po pokoju.

**Dlaczego teraz.** Jeśli wspólna wojna ma ułatwiać sojusz (Q114), trzeba ustalić, czy pomaga także chwilę po jej zakończeniu.

**Pytanie.** Czy cywilizacje, które w przeszłości walczyły z tym samym wrogiem, mają dostać premię do sojuszu, i na jak długo?

**A: Nie, liczy się tylko wojna trwająca teraz.**
- Gracz: zmian nie widzi. Premia znika razem z końcem wojny.
- Za: zero ryzyka i zero pracy; brak nowych danych w zapisie gry.
- Przeciw: nie realizuje słowa „walczyła” z Twojej prośby; wojna zakończona pokojem nie zostawia śladu; sojusz powstaje tylko w trakcie wojny.
- Implementacja: brak. Testy: bez zmian.

**B (Rekomendowane): Premia trwa jeszcze krótko po zakończeniu wspólnej wojny.**
- Gracz: komputer, z którym razem biłeś wroga, jeszcze przez krótkie okno po wojnie nadal traktuje Cię łaskawiej przy propozycji sojuszu (tak samo jak w trakcie wojny, nie mocniej). Okno ustawiamy analogicznie do istniejących okien w grze, na przykład 10 tur jak okno odwetu; dokładna wartość do ustalenia z pomiaru, NIE ZMIERZONO.
- Za: realizuje „walczyła”; premia nie rośnie ponad to, co już jest; krótkie okno ogranicza ryzyko, że sojusze powstaną bez powodu.
- Przeciw: trzeba zapisać dla każdej pary, kiedy ostatnio wspólnie walczyły; zmiana formatu zapisu gry (stare zapisy bez pola traktujemy jako brak pamięci); więcej do przetestowania niż w A.
- Implementacja: dodatkowe pole w danych pary cywilizacji i odczyt w sprawdzeniu „wspólny wróg”. Praca mała do średniej, dwa pliki.
- Testy: nowe testy okna czasowego; test zgodności starych zapisów.

**C: Trwała pamięć: kto wspólnie pokonał wroga, zostaje „towarzyszem broni”.**
- Gracz: po wspólnym zwycięstwie jednorazowy, trwały bonus do zaufania z tą cywilizacją.
- Za: najsilniejszy, najbardziej „fabularny” efekt; nagradza wspólne zwycięstwa.
- Przeciw: bonus kumuluje się bez końca i może po cichu zdominować balans; trudno go później zdjąć; wymaga ustalenia, co znaczy „pokonany wróg”; największa praca z trzech.
- Implementacja: nowa trwała pamięć w zapisie, reguła zwycięstwa, interfejs z informacją. Praca duża.
- Testy: nowe testy zwycięstwa i trwałości; pomiar balansu w 60-turowych partiach.

**Rekomendacja: B.** Jest najbliższy Twojemu słowu „walczyła”, a ryzyko balansu jest małe, bo bonus ma tę samą siłę co dziś i wygasa. C jest kuszące, ale trwałe, kumulujące się bonusy bez pomiaru to ryzyko.

Szczegóły: diplomacy.ts l.1822 (`wspolnyWrog_zaufanie_perTura`) i dane pary w `main.ts` (`getDiploPairMeta`); istniejące okna: `wiarygodnoscOdwetOknoTur`, `wiarygodnoscP4OknoBezWojnyTur`.

---

## Q116 · Koalicja przeciw graczowi: wrogie cywilizacje, które w ogóle Ci nie ufają

**Sytuacja.** Gdy dwie cywilizacje nie mają do Ciebie żadnego zaufania ani dobrych stosunków, dziś silniejsza po prostu wypowiada Ci wojnę sama, a słabsza nic nie robi. Nie zdarza się, że razem uderzą w Ciebie.

**Cel.** Żeby przeciwnicy na Normalnym i Trudnym potrafili łączyć siły przeciwko graczowi i gra była bardziej wymagająca. Poziom Łatwy zostaje bez tego mechanizmu (Twoja decyzja, bez pytania).

**Dlaczego teraz.** To najbardziej ryzykowna część zlecenia dla balansu: łatwo o sytuację, z której gracz nie ma jak się wyrwać. Decyzję o sile trzeba podjąć przed implementacją, a ustalenia z „nożem w plecy” słabszej AI (osobne zlecenie) zależą od niej.

**Pytanie.** Jak mocno wrogie Ci cywilizacje mogą się połączyć przeciw Tobie?

**A: Koalicja tylko wtedy, gdy ktoś już z Tobą walczy.**
- Gracz: jeśli jedna cywilizacja jest już z Tobą w wojnie, a druga ma zerowe zaufanie do Ciebie, to ta druga może zawrzeć z nią sojusz i dołączyć do wojny. Dostajesz ostrzeżenie, że powstała koalicja.
- Za: najmniej ryzyka; nie wywołuje nowych wojen z niczego, tylko pogłębia istniejące; wykorzystuje istniejące dołączanie sojusznika do wojny, więc najmniej pracy.
- Przeciw: efekt jest mniej spektakularny; bez wojny z jedną z nich nie powstaje; zadziała rzadko.
- Implementacja: AI↔AI sojusz z tym samym zerowym zaufaniem plus istniejący obowiązek dołączania do wojny; komunikat dla gracza. Praca mała do średniej.
- Testy: nowy test koalicji i test, że Łatwy jej nie uruchamia; pomiar liczby koalicji w partiach 60 tur.

**B (Rekomendowane): Koalicja tylko przeciw liderowi: gdy jesteś wyraźnie najsilniejszy.**
- Gracz: jeśli jesteś najsilniejszą cywilizacją, a dwie inne mają do Ciebie zerowe zaufanie, mogą zawiązać koalicję i razem Cię zaatakować. Jeśli nie jesteś liderem, koalicja przeciw Tobie nie powstaje.
- Za: naturalnie dogania lidera (zasada „wszyscy przeciw najsilniejszemu”); nie dobija słabszego gracza; chroni przed błędnym kołem przegranych.
- Przeciw: karze za sukces, co może zniechęcać do rozwoju; „lider” trzeba jednoznacznie zdefiniować (do ustalenia przy implementacji, NIE ZMIERZONO, jak często gracz jest liderem); więcej reguł do przetestowania niż w A.
- Implementacja: sojusz AI↔AI, warunek „gracz jest najsilniejszy” (istnieje już pomiar siły i ocena przewagi) oraz komunikat. Praca średnia.
- Testy: testy warunku lidera, test wyłączenia dla Łatwego, testy hegemona/siły sojuszu zmienią się nieznacznie.

**C: Koalicja zawsze, gdy dwie cywilizacje mają do Ciebie zerowe zaufanie, niezależnie od siły.**
- Gracz: dwie wrogie cywilizacje zawsze mogą się połączyć i uderzyć razem, także gdy jesteś słabszy.
- Za: wprost spełnia „wrogie cywilizacje z zerowym zaufaniem mogą zawiązać sojusz i wspólnie atakować”; największa wyrazistość.
- Przeciw: największe ryzyko dla balansu — słabszego gracza mogą dobić dwie AI naraz, bez wyjścia; w połączeniu z „nożem w plecy” słabszej AI może dać natychmiastowe wojny na wielu frontach; bardzo trudne do wyważenia bez pomiaru.
- Implementacja: ten sam sojusz AI↔AI bez warunku siły, plus dodatkowe ograniczenia (ograniczenie liczby koalicji, czasu od początku partii), które trzeba dopisać dla bezpieczeństwa. Praca średnia, ale testów balansu dużo.
- Testy: nowe testy koalicji, pomiary 60-turowe na Normalnym i Trudnym, wszystkie poziomy trudności.

**Rekomendacja: B.** Daje to, o co prosisz (koalicje na Normalnym i Trudnym), ale zawiera je tam, gdzie ma sens i gdzie gracz ma szansę się bronić. C jest zbyt niebezpieczne bez pomiaru. A jest bezpieczne, ale zadziała tak rzadko, że efektu możesz w ogóle nie zauważyć. Można zacząć od A i dodać B, jeśli pomiar pokaże zbyt mało koalicji.

Szczegóły: `processDiploCrisisQueue` (main.ts l.12451), alliance-war-obligation.ts, zlecenie R-WEB-DIPLO-ZERO-TRUST-WEAKER-AI-KNIFE-IN-BACK-Q1, pomiar #433.

---

**Powiązania (do uwzględnienia przed zadaniem pytań właścicielowi).** Q114 odpowiada na „kto i jak łatwo”, Q115 na „jak długo po wojnie”, Q116 na „koalicja przeciw graczowi”. Q116 zależy od istnienia sojuszy AI↔AI z Q114: jeśli właściciel wybierze Q114 = C, Q116 wymaga osobnej, dopisanej warstwy sojuszy AI↔AI, więc praca rośnie.