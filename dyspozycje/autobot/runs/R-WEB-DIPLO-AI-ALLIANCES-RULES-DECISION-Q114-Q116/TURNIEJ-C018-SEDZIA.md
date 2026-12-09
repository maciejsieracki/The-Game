## 1. Ocena projektów

Weryfikacja w kodzie potwierdza oba projekty w faktach kluczowych. Sojusz gracz–komputer wymaga Zaufania 90 i Relacji 130. Wspólny wróg daje +1 Zaufania na turę. Aktywność dyplomacji wynosi 0,8 / 1,0 / 1,25 (łatwy / normalny / trudny). Komputery między sobą sojuszy nie zawierają poza „siostrzanymi” miastami-państwami. Komenda „zaproponuj sojusz” skierowana do innego komputera jest dziś po cichu gubiona: w pętli wykonawczej obsługiwane są tylko prośby o pokój i handel surowcem. Sojusz występuje w dwóch rodzajach, obronnym i pełnym, więc wariant „sojusz obronny” z projektu B ma oparcie w kodzie. **Projekt A** ma świetną strukturę, uczciwy pomysł ostrzeżenia dla gracza i limitu uczestników koalicji oraz trafnie wskazuje lukę w kodzie. Psują go zmyślone zakresy liczb („kilkanaście do kilkudziesięciu tur”) i żargon w konsekwencjach („pętla tury”, „ziarno”, „powtarzalność przebiegu”, „limit wojen w Kamieniu”). Jego warianty Q114-C i Q115-C są słabe, bo nie spełniają prośby właściciela, więc nie są prawdziwymi alternatywami. **Projekt B** trzyma się faktów i używa tylko liczb już istniejących w grze (okno odwetu 10 tur). Ma też najlepszy wariant „sojusz obronny a pełny” i wariant koalicji „tylko przeciw liderowi”. Jest jednak mniej szczegółowy w koalicji i ma pytanie Q116-A („tylko gdy ktoś już walczy”), które realnie niczego nie zmienia. Wersja końcowa łączy: z A ostrzeżenie, limit dwóch uczestników i stopniowanie premii, a z B uczciwość liczb, rozróżnienie rodzaju sojuszu i wariant „przeciw liderowi”. Wszędzie usunięto liczby bez pomiaru i żargon.

---

## 2. WERSJA KOŃCOWA

Kolejność: Q114, Q115, Q116. Q115 działa niezależnie od wyboru w Q114: przy wariancie C obejmuje tylko sojusze z Tobą. Q116 zakłada, że komputery mogą się sprzymierzać między sobą (Q114 A albo B). Przy Q114 = C trzeba by tę możliwość dopisać osobno, więc praca w Q116 rośnie.

---

### Q114 — Wróg mojego wroga: czy cywilizacje walczące z tym samym przeciwnikiem mają łatwiej zawierać sojusz

**Sytuacja w grze.** Dwie cywilizacje prowadzą wojnę z tą samą trzecią. Dziś wspólny wróg daje im tylko drobny, stały przyrost Zaufania, jeden punkt na turę. Sojusz wciąż wymaga bardzo wysokiego Zaufania i wysokiej Relacji, więc zwykle do niego nie dochodzi. Komputerowe cywilizacje nie zawierają między sobą sojuszy w ogóle. Wyjątkiem są tylko „siostrzane” miasta-państwa jednego klastra. Wojny wyglądają więc jak walka każdego z każdym.

**Cel.** Wspólny wróg ma realnie zbliżać cywilizacje: komputer chętniej proponuje Ci sojusz, a komputery chętniej łączą się ze sobą. Przeciwnik nadal ma być wymagający, więc sojusz nie powstaje z niczego.

**Dlaczego teraz.** To zlecenie z dziś. Od tej decyzji zależą pytania Q115 i Q116, bo bez niej nie wiadomo, kto w ogóle może się sprzymierzać.

**Warianty**

**A (Rekomendowane) — Wspólna wojna stopniowo obniża wymagania sojuszu; komputery między sobą zawierają tylko sojusze obronne.**
- Co zobaczysz w grze: komputer, który walczy z tym samym wrogiem co Ty, zaproponuje Ci sojusz wcześniej niż dziś. W oknie dyplomacji zobaczysz powód („wspólny wróg”). Im dłużej trwa wspólna wojna, tym łatwiej o sojusz, aż do ustalonego sufitu. Zaufanie i Relacja nadal muszą być dodatnie, więc wrogowie, którzy się nie znoszą, nie sprzymierzą się z samego powodu wspólnego wroga. Dwa komputery walczące z tym samym wrogiem mogą zawrzeć sojusz obronny. Taki sojusz bije się w obronie, ale nie wciąga w cudze wojny zaczepne (potwierdzić przy wdrożeniu, jak dokładnie wciąga w wojnę).
- Za: (1) widać „bloki” powstające z wojen, a nie z losowości; (2) te same zasady dla Ciebie i dla komputera, a powód jest widoczny; (3) obronny sojusz komputerów nie rozlewa wojen, więc przeciwnik nie staje się z automatu potężniejszy.
- Przeciw: (1) trzeba dobrać, jak szybko i jak mocno wymagania spadają. Przy zbyt małej zmianie nic nie będzie widać, a przy zbyt dużej powstaną stałe bloki, a konkretne wartości NIE ZMIERZONO; (2) sojusze obronne są mniej widowiskowe niż pełne; (3) jedna wojna może zawiązać kilka sojuszy naraz, więc trzeba pilnować limitu sojuszy.
- Konsekwencja implementacyjna: obniżenie wymagań sojuszu w zależności od liczby tur wspólnej wojny (dla Ciebie i dla komputerów); dopisanie brakującej ścieżki, w której komputer zawiera sojusz z innym komputerem (dziś taka propozycja jest tworzona, ale jest po cichu porzucana); wiersz „Wspólny wróg” w oknie dyplomacji; sprawdzenie limitu sojuszy. Praca średnia: dyplomacja komputera, ekran dyplomacji i obsługa tury.
- Konsekwencja testowa: nowe sprawdzenia sojuszy komputer–komputer; pomiar pełnych partii (60 tur) przed i po zmianie: ile sojuszy powstaje i ile wojen między komputerami trwa „wiecznie”; sprawdzenie, że ta sama partia daje ten sam przebieg oraz poprawnego zapisu i wczytania gry. Zmienią się dotychczasowe sprawdziany sojuszy gracz–komputer.

**B — Wspólny wróg niemal automatycznie robi z cywilizacji sojuszników; komputery zawierają pełne sojusze.**
- Co zobaczysz w grze: prawie każde dwie cywilizacje walczące z tym samym wrogiem szybko się sprzymierzają, a ich sojusze wciągają się w swoje wojny. Świat dzieli się na wyraźne bloki.
- Za: (1) najsilniejszy efekt „żywego świata”, widoczny już w pierwszych partiach; (2) łatwe do zrozumienia.
- Przeciw: (1) pełne sojusze łączą wszystkich w jedną wojnę, więc wojny mogą być większe, a nie krótsze; (2) walcząc z jednym wrogiem możesz nagle mieć przeciw sobie cały blok; (3) łamie dzisiejszą zasadę, że zaufanie buduje się latami.
- Konsekwencja implementacyjna: jak w A, ale z prostszą regułą bez stopniowania i z przeliczeniem obowiązku dołączania do wojen na pełne sojusze. Praca duża w balansie.
- Konsekwencja testowa: jak w A, ale z pomiarami na wszystkich trzech poziomach trudności, bo wyniki mogą mocno wahać się między partiami. Zmienią się testy obowiązku dołączania do wojny.

**C — Zmiana tylko dla Ciebie; komputery między sobą bez zmian.**
- Co zobaczysz w grze: komputer walczący z tym samym wrogiem co Ty chętniej zgodzi się na sojusz z Tobą. Komputery między sobą dalej się nie sprzymierzają, więc ich wojny pozostają „wieczne”.
- Za: (1) najmniejsza praca i prawie zero ryzyka dla równowagi; (2) łatwe do cofnięcia.
- Przeciw: (1) nie spełnia prośby „cywilizacje między sobą”; (2) świat wygląda jak dotąd.
- Konsekwencja implementacyjna: tylko obniżenie wymagań sojuszu z Tobą. Praca mała.
- Konsekwencja testowa: kilka sprawdzeń sojuszu gracz–komputer; reszta bez zmian.

**Rekomendacja: A (Rekomendowane).** Realizuje Twoje „wróg mojego wroga” widocznie i uczciwie dla Ciebie i dla komputerów, a sojusze obronne komputerów ograniczają ryzyko rozlewania wojen. B jest zbyt ryzykowne bez pomiaru, C nie odpowiada na „cywilizacje między sobą”.

Szczegóły: gra/src/game/diplomacy.ts (allianceCoreMet, wspolnyWrog_zaufanie_perTura); gra/src/game/ai.ts ok. l. 7443–7488 (propozycja sojuszu, rodzaje obronny/pełny); gra/src/main.ts ok. l. 45551–45588 (pętla wykonawcza: brak gałęzi dla sojuszu komputer–komputer) i ok. l. 24381 (jedyne dziś sojusze komputerów: siostry klastra); gra/src/game/alliance-war-obligation.ts; gra/data/diplomacy.json.

---

### Q115 — Pamięć wspólnej wojny: czy „walczyła z tym samym” liczy się także po jej zakończeniu

**Sytuacja w grze.** Dwie cywilizacje przez wiele tur walczyły z tym samym wrogiem, a potem wojna się skończyła (pokój albo zniszczenie wroga). Dziś gra od razu o tym zapomina: z końcem wojny znika wspólny wróg i cała premia. Dawni towarzysze broni traktują się jak obcy.

**Cel.** Wspólna walka zostawia ślad w relacji, który słabnie z czasem i nie daje wiecznych sojuszy.

**Dlaczego teraz.** Zapytałeś wprost, czy cywilizacja dostaje premię za to, że walczyła z tym samym wrogiem. Dziś odpowiedź brzmi: nie ma pamięci. Wymaga to nowego zapisu w stanie gry, więc decyzję trzeba podjąć przed pracą.

**Warianty**

**A (Rekomendowane) — Krótka pamięć: premia trwa jeszcze przez krótkie okno po wojnie i wygasa.**
- Co zobaczysz w grze: po zakończeniu wspólnej wojny komputer, z którym razem biłeś wroga, jeszcze przez jakiś czas traktuje Cię łaskawiej przy propozycji sojuszu (nie mocniej niż w trakcie wojny), a potem premia wygasa. W oknie dyplomacji widać wiersz „Wspólna wojna z X (pamięć)”. Punkt wyjścia: okno rzędu 10 tur, jak istniejące okno odwetu. Dokładna wartość NIE ZMIERZONO i wymaga pomiaru.
- Za: (1) daje poczucie historii bez wiecznych sojuszy; (2) działa tak samo dla Ciebie i dla komputerów; (3) premia nie rośnie ponad to, co dziś daje wspólna wojna.
- Przeciw: (1) trzeba zapamiętywać, kiedy każda para ostatnio razem walczyła, czyli zmienić format zapisu gry (stare zapisy ładują się bez śladu pamięci); (2) premia po wojnie może zaskoczyć kogoś, kto myślał, że „stara wojna się skończyła”.
- Konsekwencja implementacyjna: nowe pole w danych pary cywilizacji, wygasanie, odczyt przy sprawdzaniu „wspólny wróg”, wiersz w oknie dyplomacji, tekst w poradniku. Praca mała do średniej.
- Konsekwencja testowa: nowe testy okna czasowego oraz zapisu i wczytania gry, w tym starych zapisów; pomiar partii przed i po.

**B — Długa pamięć: kto razem walczył, zostaje „towarzyszem broni” do końca gry, a premia słabnie bardzo powoli.**
- Co zobaczysz w grze: cywilizacje, które kiedyś razem walczyły, sprzymierzają się łatwiej przez całą partię. Sojusze „z tradycją” są trwałe i wyraźne.
- Za: (1) mocne poczucie historii; (2) nagradza wspólne zwycięstwa.
- Przeciw: (1) może utrwalać stałe bloki i „zamrażać” mapę dyplomatyczną; (2) trudno później zdjąć bonus, a trzeba jeszcze ustalić, co znaczy „pokonany wróg”; (3) kumulujące się bonusy bez pomiaru mogą po cichu zmienić balans.
- Konsekwencja implementacyjna: jak w A, ale z trwałą pamięcią, regułą zwycięstwa i dłuższym opisem w poradniku. Praca duża.
- Konsekwencja testowa: jak w A, plus pomiar dłuższych partii niż 60 tur, bo skutek widać dopiero później.

**C — Bez pamięci: premia tylko podczas trwającej wspólnej wojny.**
- Co zobaczysz w grze: bez zmian wobec Q114. Z końcem wojny premia znika.
- Za: (1) zero nowych danych do zapisu; (2) najprostsze do wyjaśnienia.
- Przeciw: (1) nie spełnia słowa „walczyła” z Twojej prośby; (2) sojusze powstają tylko w trakcie wojny.
- Konsekwencja implementacyjna: brak pracy ponad Q114.
- Konsekwencja testowa: brak nowych sprawdzeń.

**Rekomendacja: A (Rekomendowane).** Najbliższe Twojemu „walczyła”, a ryzyko dla równowagi jest małe, bo premia ma dzisiejszą siłę i wygasa. B jest kuszące, ale trwałe, kumulujące się bonusy bez pomiaru to ryzyko. C nie odpowiada na Twoje pytanie.

Szczegóły: gra/src/game/diplomacy.ts (wspolnyWrog_zaufanie_perTura); dane pary cywilizacji w gra/src/main.ts; istniejące okna czasowe: wiarygodnoscOdwetOknoTur (10 tur) i wiarygodnoscP4OknoBezWojnyTur (30 tur) w gra/data/diplomacy.json; czynniki okna dyplomacji w gra/src/game/diplomacy-factors.ts; zmiana wersji zapisu gry.

---

### Q116 — Koalicja przeciw Tobie: czy wrogie cywilizacje, które nie mają z Tobą ani Zaufania, ani żadnych stosunków, mogą zawiązać sojusz i atakować razem (tylko Normalny i Trudny)

**Sytuacja w grze.** Dwie komputerowe cywilizacje mają zerowe Zaufanie i zerowe stosunki z Tobą. Dziś silniejsza z nich po kilku turach sama Ci wypowiada wojnę, a słabsza nic nie robi. Nie zdarza się, że uderzą razem. Poziom Łatwy zostaje poza zmianą, zgodnie z Twoim zleceniem.

**Cel.** Na Normalnym i Trudnym wrogie Ci cywilizacje potrafią połączyć siły i dać wymagającego przeciwnika, ale nie odbierają Ci szansy na reakcję.

**Dlaczego teraz.** To trzecia część Twojego zlecenia i najbardziej ryzykowna dla równowagi: łatwo o sytuację, z której nie ma wyjścia. Siłę koalicji trzeba ustalić przed pracą, bo osobne zlecenie „nóż w plecy” słabszej cywilizacji od niej zależy.

**Warianty**

**A (Rekomendowane) — Koalicja najwyżej dwóch cywilizacji, z ostrzeżeniem dla Ciebie i po początkowym okresie spokoju.**
- Co zobaczysz w grze: dwie cywilizacje o zerowym Zaufaniu i zerowych stosunkach z Tobą mogą zawiązać sojusz i wspólnie wypowiedzieć Ci wojnę. Nie ma to miejsca wcześniej, niż pozwalają na to dzisiejsze zasady wojen między cywilizacjami (początkowy okres spokoju, dziś 40 tur). Dostajesz ostrzeżenie z zapasem kilku tur i widzisz sojusz oraz jego powód w oknie dyplomacji. Koalicja rozpada się, gdy któraś strona zawrze z Tobą pokój albo przestaje spełniać warunek zerowego Zaufania. Zasady są te same na Normalnym i Trudnym, ale na Trudnym komputery proponują sojusze chętniej, bo mają wyższą aktywność dyplomacji.
- Za: (1) groźne, a jednocześnie przewidywalne: masz czas na reakcję; (2) nie łamie dzisiejszych ograniczeń wojen; (3) zachowuje zasadę, że nie jesteś atakowany „bez ostrzeżenia”.
- Przeciw: (1) może być zbyt łagodne dla doświadczonego gracza; (2) wymaga nowej reguły wyboru wspólnego celu i terminu wypowiedzenia; (3) wspólny atak zależy od tego, jak komputer prowadzi wojnę, co trzeba osobno sprawdzić.
- Konsekwencja implementacyjna: warunek koalicji (zerowe Zaufanie i zero stosunków z Tobą, tylko Normalny i Trudny), zawarcie sojuszu komputer–komputer (patrz Q114), wspólne wypowiedzenie wojny z odstępem od ostrzeżenia, limit dwóch uczestników, rozpad koalicji, komunikaty i opis w poradniku. Praca duża: dyplomacja komputera, obsługa tury i interfejs.
- Konsekwencja testowa: pomiar partii 60-turowych na Normalnym i Trudnym przed i po (ile powstaje koalicji, jak szybko przychodzi wojna, ile miast traci gracz); sprawdzenie, że Łatwy nie zmienia się wcale; ten sam przebieg dla tej samej partii; zapis i wczytanie gry; nowe testy ostrzeżenia.

**B — Koalicja tylko przeciw liderowi: powstaje, gdy jesteś wyraźnie najsilniejszą cywilizacją.**
- Co zobaczysz w grze: jeśli jesteś najsilniejszy, a dwie inne cywilizacje mają do Ciebie zerowe Zaufanie, mogą zawiązać koalicję i razem Cię zaatakować. Jeśli nie jesteś liderem, koalicja przeciw Tobie nie powstaje. Ostrzeżenie i rozpad jak w A.
- Za: (1) dogania lidera zasadą „wszyscy przeciw najsilniejszemu”; (2) nie dobija słabszego gracza.
- Przeciw: (1) karze za sukces, co może zniechęcać do rozwoju; (2) „lidera” trzeba jednoznacznie zdefiniować, a jak często gracz nim jest, NIE ZMIERZONO; (3) nie spełnia dosłownie prośby, bo zawęża koalicję do jednej sytuacji.
- Konsekwencja implementacyjna: jak w A, plus warunek „gracz jest najsilniejszy” oparty na istniejącej ocenie siły. Praca duża, trochę większa niż w A.
- Konsekwencja testowa: jak w A, plus testy warunku lidera. Zmienią się też testy oceny przewagi i siły sojuszu.

**C — Koalicja bez ograniczeń i bez zapowiedzi.**
- Co zobaczysz w grze: dowolna liczba cywilizacji o zerowym Zaufaniu i zerowych stosunkach z Tobą tworzy sojusz i atakuje razem natychmiast, bez ostrzeżenia, także gdy jesteś słabszy.
- Za: (1) najsilniejsza presja i największe wyzwanie; (2) prosta reguła.
- Przeciw: (1) może być odbierane jako niesprawiedliwe: nie masz czasu ani informacji, żeby zareagować; (2) łatwo prowadzi do „wspólnego dobijania” słabszego gracza, zwłaszcza w połączeniu z „nożem w plecy”, bo wojny pojawią się na wielu frontach naraz; (3) trudne do wyważenia bez pomiaru.
- Konsekwencja implementacyjna: jak w A, ale bez ostrzeżenia i bez limitu uczestników. Praca podobna, ryzyko balansu największe.
- Konsekwencja testowa: te same pomiary co w A, z naciskiem na to, ile miast tracisz w pierwszych 60 turach; wyniki mogą mocno wahać się między partiami.

**Rekomendacja: A (Rekomendowane).** Daje wspólny atak dokładnie tam, gdzie prosiłeś (zerowe Zaufanie i zerowe stosunki, Normalny i Trudny), ale w uczciwej formie: z ostrzeżeniem, z limitem uczestników i z możliwością rozpadu. B jest bezpieczne, ale zadziała rzadko. C jest zbyt niebezpieczne bez pomiaru.

Szczegóły: gra/src/main.ts ok. l. 12451 (processDiploCrisisQueue: silniejsza strona wypowiada, gracz nigdy automatycznie); gra/data/war-rules-params.json (delayInterCivWarsUntilTurn = 40) i gra/src/game/war-rules-multiwar.ts; gra/data/ai-params.json (aktywność dyplomacji 0,8 / 1,0 / 1,25); gra/src/game/alliance-war-obligation.ts; powiązane zlecenia: „nóż w plecy” słabszej AI (R-WEB-DIPLO-ZERO-TRUST-WEAKER-AI-KNIFE-IN-BACK-Q1, #432) i pomiar sojuszy (#433, #434).

---
UWAGI SĘDZIEGO:
NARUSZENIA PROJEKTÓW

Projekt A:
- Zmyślone zakresy liczb bez pomiaru: „po kilkunastu turach wspólnej wojny” (Q114-A) oraz „kilkanaście do kilkudziesięciu tur” (Q115-A). Usunięto, zastąpiono punktem wyjścia 10 tur z istniejącego okna odwetu oraz NIE ZMIERZONO.
- Żargon w opisach opcji i konsekwencjach: „pętla tury”, „ziarno”, „powtarzalność przebiegu”, „limit wojen w Kamieniu”, „ścieżka wojskowa komputera”. Uproszczono.
- Warianty C w Q114 i Q115 prawie nie różnią się od siebie i nie spełniają prośby właściciela, więc są słabymi alternatywami. Scalono je z wariantami „tylko dla gracza” (Q114-C) i „bez pamięci” (Q115-C).
- Wariant Q116-C („sojusz bez koordynacji ataku”) jest zasadniczo nierealizowalny w sensie ważności, bo cywilizacje z zerowym Zaufaniem i tak są w wojnie z graczem. Zastąpiono go wariantem „przeciw liderowi”.
- Pochwała: ostrzeżenie dla gracza, limit uczestników koalicji i trafna diagnoza luki (komenda sojuszu do innego komputera jest po cichu porzucana).

Projekt B:
- Q116-A („koalicja tylko gdy ktoś już walczy z graczem”) realnie prawie nic nie zmienia, więc nie jest wartościową opcją.
- Q114-A miesza dwa skutki w jednym wariancie (łatwiejszy sojusz dla gracza plus sojusz obronny komputerów). Zachowano, bo są spójne, ale scalono ze stopniowaniem z projektu A.
- Q115-C „trwała pamięć” opisano jako „jednorazowy bonus” i „kumulujący się” jednocześnie. Doprecyzowano jako długą pamięć słabnącą bardzo powoli.
- Rekomendacja Q116-B („tylko przeciw liderowi”) zawęża prośbę właściciela. W wersji końcowej rekomendowana jest wersja z ostrzeżeniem i limitem, a „lider” jest wariantem B.
- Pochwała: uczciwe NIE ZMIERZONO, brak zmyślonych liczb, rozróżnienie sojusz obronny/pełny, wykorzystanie istniejącego okna odwetu (10 tur).

Zachowano ID Q114, Q115, Q116 bez scalania i dzielenia. Pytania są odrębnymi decyzjami (kto, jak długo, koalicja przeciw graczowi).

FAKTY ZWERYFIKOWANE W KODZIE
- diplomacy.json: progSojuszZaufanie = 90, progSojuszRelacja = 130, wspolnyWrog_zaufanie_perTura = 1, wspolnyWrogNawiazanie_zaufanie = 5, wspolnyWrogAkceptacja_respekt = 10. Funkcja allianceCoreMet ma parametr ulgi zaufanieEase.
- ai-params.json: dyplomacja_aktywnosc 0,8 / 1,0 / 1,25 dla poziomów 1 / 2 / 3. PROG_SOJUSZ = 0,6 w ai.ts l. 6351.
- ai.ts: komenda zaproponuj_sojusz ma pole allianceKind ('defensywny' | 'pelny').
- main.ts l. 45545–45595: dla celu innego niż gracz (0) obsługiwane tylko zaproponuj_pokoj / oferuj_trybut_za_pokoj (prośba o pokój AI–AI) oraz zaproponuj_handel_surowiec; zaproponuj_sojusz nie ma tam gałęzi (potwierdza lukę).
- main.ts l. 24363: komentarz „dyplomacja AI↔AI dziś NIE ISTNIEJE poza gracz↔AI”; jedyne sojusze AI–AI to siostry klastra (formSisterAlliancesIfThreatened).
- war-rules-params.json: delayInterCivWarsUntilTurn = 40.
- PYTANIA-OTWARTE.md: ostatnie ECHO to Q113, więc numeracja Q114–Q116 jest wolna.

NIE ZMIERZONO / NIEZWERYFIKOWANE
- Jak często AI–AI zawierają sojusze w pełnych partiach 60-turowych (zadanie #433).
- Ile wojen AI–AI trwa „wiecznie”.
- Jak często dwie komputerowe cywilizacje jednocześnie mają zerowe Zaufanie i zerowe stosunki z graczem.
- Jak często gracz jest „liderem” siły (potrzebne dla Q116-B).
- Dobór siły i tempa obniżania wymagań sojuszu (Q114-A) oraz długości okna pamięci (Q115-A); 10 tur to tylko punkt wyjścia z istniejącego okna odwetu.
- Czy delayInterCivWarsUntilTurn = 40 dotyczy każdej wojny między cywilizacjami, czy tylko wojen wymuszonych epoką. Opis w pliku wspomina wojny wymuszone epoką, więc w tekście użyto sformułowania „dzisiejsze zasady wojen między cywilizacjami” i trzeba to potwierdzić przy wdrożeniu.
- Dokładne działanie sojuszu obronnego przy wciąganiu w wojnę (alliance-war-obligation.ts) — oznaczone w Q114-A jako do potwierdzenia przy wdrożeniu.
- Pomiar interakcji z zadaniem „nóż w plecy” słabszej AI (#432).