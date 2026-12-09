## PROJEKT A (żywszy świat dyplomatyczny, groźny, ale sprawiedliwy przeciwnik) — pytania Q114, Q115, Q116

Kolejność: Q114 → Q115 → Q116. Q115 ma sens tylko wtedy, gdy w Q114 wybrano A albo B. Q116 jest niezależne od pozostałych.

---

### Q114 — „Wróg mojego wroga jest moim przyjacielem”: jak bardzo ułatwić sojusz dwóm cywilizacjom, które walczą z tym samym przeciwnikiem

**Sytuacja w grze.** Dwie cywilizacje prowadzą wojnę z tą samą trzecią. Dziś daje im to tylko drobny, stały przyrost Zaufania co turę. Sojusz wciąż wymaga wysokiego Zaufania i wysokiej Relacji, więc zwykle do niego nie dochodzi. Dla dwóch komputerowych cywilizacji sojusz między sobą praktycznie nie powstaje wcale. Sojusze komputer–komputer zawierają dziś tylko „siostrzane” miasta-państwa tego samego klastra. Każda wojna wygląda więc jak walka wszystkich ze wszystkimi.

**Cel.** Wspólny wróg ma realnie zbliżać cywilizacje: widać to w panelu dyplomacji, a komputer i gracz mogą zawierać sojusze „przeciw komuś”. Przeciwnik ma pozostać wymagający, więc sojusz nie powstaje z niczego.

**Dlaczego teraz.** Właściciel zgłosił to dziś. Reguły sojuszy komputera trzeba zmienić jednym podejściem, razem z Q115 i Q116. Inaczej każda z tych zmian rozjedzie się z pozostałymi.

**Warianty**

**A — Wspólna wojna obniża wymagania sojuszu, bez przeskakiwania zaufania (Rekomendowane).**
- Co zobaczy gracz: komputerowe cywilizacje walczące z tym samym wrogiem po kilkunastu turach wspólnej wojny coraz częściej zawierają sojusz. Gracz, który walczy z tym samym wrogiem co komputer, widzi to samo: komputer chętniej proponuje mu sojusz i w panelu jest czytelny powód („wspólny wróg”). Wymagania spadają stopniowo wraz z liczbą tur wspólnej wojny, do ograniczonego maksimum. Sojusz nadal wymaga dodatniego, realnego Zaufania i Relacji. Obcy, którzy się nie znoszą, nie sprzymierzą się z samego powodu wspólnego wroga.
- Za: (1) żywy świat — widać „bloki” powstające z wojen, a nie z losowości; (2) sprawiedliwe — te same zasady dla gracza i komputera, a premia jest widoczna w panelu i da się ją wytłumaczyć graczowi; (3) przeciwnik nie staje się z automatu potężniejszy, bo premia rośnie powoli i ma sufit.
- Przeciw: (1) wymaga ostrożnego wyskalowania, bo za mała premia nic nie zmieni, a za duża da „wieczne bloki”; (2) pojedyncza wojna może zawiązać kilka sojuszy naraz, więc trzeba pilnować limitu sojuszy; (3) część wcześniejszych ustaleń o tempie budowania zaufania trzeba będzie ponownie zmierzyć.
- Konsekwencja implementacyjna: (a) po stronie komputera trzeba w ogóle dopisać zawieranie sojuszu między dwiema komputerowymi cywilizacjami (dziś taka propozycja jest tworzona, ale jest po cichu porzucana — to luka, a nie osobna decyzja); (b) premia do wymagań sojuszu zależna od liczby tur wspólnej wojny; (c) wiersz „Wspólny wróg” w panelu dyplomacji; (d) obsługa limitu sojuszy i obowiązku dołączenia sojusznika do wojny. Praca średnia, dotyka dyplomacji komputera, panelu dyplomacji i pętli tury.
- Konsekwencja testowa: nowe sprawdzenia powstawania sojuszy komputer–komputer, pomiar pełnych 60-turowych partii przed i po (ile sojuszy, ile wojen trwa „wiecznie”), kontrola powtarzalności przebiegu dla tego samego ziarna oraz zapisu i wczytania gry. Zmienią się dotychczasowe sprawdziany progów sojuszu między graczem a komputerem.

**B — Wspólny wróg niemal automatycznie robi z cywilizacji sojuszników.**
- Co zobaczy gracz: prawie każde dwie cywilizacje walczące z tym samym wrogiem szybko się sprzymierzają. Świat dzieli się na wyraźne bloki, a wojny stają się wielostronne.
- Za: (1) najsilniejszy efekt „żywego świata”, widoczny już w pierwszych partiach; (2) łatwe do zrozumienia dla gracza.
- Przeciw: (1) ryzyko zbyt dużych bloków, które przestają być groźnym, ale uczciwym przeciwnikiem — gracz walczący z jednym wrogiem może nagle mieć przeciw sobie cały blok; (2) łamie dotychczasową filozofię „zaufanie buduje się latami”; (3) ogranicza ją tylko limit sojuszy, więc trudniej to przewidzieć i zbalansować.
- Konsekwencja implementacyjna: jak w A, ale z prostszą regułą i bez stopniowania. Praca mniejsza w samym kodzie, większa w późniejszym balansie.
- Konsekwencja testowa: ten sam zestaw pomiarów co w A, ale z większym ryzykiem niestabilności wyników (wahania między ziarnami), więc trzeba więcej partii pomiarowych.

**C — Tylko odblokować sojusze komputer–komputer według dzisiejszych wymagań.**
- Co zobaczy gracz: wspólny wróg nadal daje tylko drobny przyrost Zaufania. Sojusze między komputerowymi cywilizacjami zdarzają się, ale rzadko.
- Za: (1) najmniejsze ryzyko zmiany równowagi; (2) szybkie do wdrożenia.
- Przeciw: (1) nie spełnia sedna prośby właściciela (częściej, „wróg mojego wroga”); (2) świat nadal wygląda jak wieczne wojny wszystkich ze wszystkimi.
- Konsekwencja implementacyjna: tylko dopisanie brakującej ścieżki zawierania sojuszu komputer–komputer. Najmniejsza praca.
- Konsekwencja testowa: pomiar powstawania sojuszy i jedno sprawdzenie ścieżki; reszta testów bez zmian.

**Rekomendacja: A (Rekomendowane).** Wspólny wróg staje się realnym powodem zbliżenia, ale premia jest stopniowa, widoczna i ograniczona. To zgadza się z osią „żywszy świat przy groźnym, ale sprawiedliwym przeciwniku”: sojusze rosną z faktów w grze, a gracz dostaje dokładnie to samo co komputer.

Szczegóły: gra/src/game/diplomacy.ts (allianceCoreMet, przyrost wspolnyWrog_zaufanie_perTura = +1); gra/src/game/ai.ts ok. l. 7443–7488 (priorytet „zaproponuj_sojusz”); gra/src/main.ts ok. l. 45551–45588 (pętla wykonawcza: brak gałęzi dla sojuszu z celem innym niż gracz); ok. l. 24439 (jedyne miejsce, gdzie komputerowe sojusze powstają — siostry klastra); gra/src/game/alliance-war-obligation.ts.

---

### Q115 — Pamięć wspólnej wojny z przeszłości: czy „walczyliśmy razem przeciw temu samemu” ułatwia sojusz także po zakończeniu wojny

**Sytuacja w grze.** Dwie cywilizacje przez wiele tur walczyły z tym samym wrogiem, a potem wojna się skończyła (pokój albo zniszczenie wroga). Dziś gra o tym od razu zapomina. Znika wspólny wróg, a z nim cała premia. Dla gracza oznacza to, że dawni „towarzysze broni” traktują się zwykle jak obcy.

**Cel.** Wspólne wojny zostawiają ślad w relacji: „walczyliśmy razem, to się pamięta”. Ślad słabnie i nie daje wiecznych sojuszy.

**Dlaczego teraz.** Właściciel zapytał wprost: czy cywilizacja dostaje premię, jeśli walczyła z tą samą cywilizacją, z którą walczy obecna. Dziś odpowiedź brzmi: nie ma pamięci. Trzeba zdecydować, jak długo i jak mocno ma ona działać, bo wymaga to nowego zapisu stanu gry.

**Warianty**

**A — Krótka, słabnąca pamięć (Rekomendowane).**
- Co zobaczy gracz: po zakończeniu wspólnej wojny premia do sojuszu zostaje przez kilkanaście do kilkudziesięciu tur i stopniowo wygasa. Im dłużej walczyli razem, tym dłuższy ślad. W panelu jest wiersz „Wspólna wojna z X (pamięć)”.
- Za: (1) daje poczucie historii bez wiecznych sojuszy; (2) działa tak samo dla gracza i dla komputera, więc jest sprawiedliwe; (3) łatwo wyjaśnić w panelu.
- Przeciw: (1) wymaga zapamiętywania liczby tur wspólnej wojny dla każdej pary, czyli nowego zapisu stanu gry; (2) premia po wojnie może zaskoczyć gracza, który myślał, że „stara wojna się skończyła”.
- Konsekwencja implementacyjna: licznik wspólnych tur wojny dla każdej pary, wygasanie, zapis i wczytanie gry z nową wersją zapisu (stare zapisy ładują się bez śladu), wiersz w panelu, tekst w poradniku. Praca średnia.
- Konsekwencja testowa: sprawdzenie zapisu i wczytania gry (w tym starych zapisów), powtarzalność przebiegu, pomiar partii przed i po. Nowe testy zapisu.

**B — Długa pamięć do końca gry, słabnąca bardzo powoli.**
- Co zobaczy gracz: cywilizacje, które kiedyś razem walczyły, sprzymierzają się łatwiej przez całą grę. Sojusze „historyczne” są trwałe i wyraźne.
- Za: (1) mocniejsze poczucie „sojuszników z tradycją”; (2) przewidywalne.
- Przeciw: (1) może utrwalać stałe bloki i „zamrażać” mapę dyplomatyczną; (2) trudniej zerwać nawet po zdradzie, więc gra może wydawać się zbyt przewidywalna; (3) większe ryzyko, że gracz po latach nadal dostaje niezrozumiały bonus lub minus.
- Konsekwencja implementacyjna: jak A, ale z powolnym wygasaniem i większym zakresem tekstów w poradniku.
- Konsekwencja testowa: jak A, ale z pomiarami dłuższych partii (więcej niż 60 tur), bo skutek widać dopiero później.

**C — Bez pamięci: premia tylko podczas trwającej wspólnej wojny.**
- Co zobaczy gracz: bez zmian wobec Q114. Po zakończeniu wojny premia znika od razu.
- Za: (1) zero nowych danych do zapisu; (2) najprostsze wyjaśnienie w grze.
- Przeciw: (1) nie spełnia drugiej części prośby właściciela („walczyła z tą samą”); (2) sojusze powstają tylko w trakcie wojny i szybko się rozpadają po pokoju.
- Konsekwencja implementacyjna: brak pracy ponad Q114.
- Konsekwencja testowa: brak nowych sprawdzeń poza Q114.

**Rekomendacja: A (Rekomendowane).** Daje „pamięć” opisaną przez właściciela bez ryzyka wiecznych bloków. Premia słabnie, jest widoczna w panelu i działa tak samo dla gracza i komputera. B jest bardziej ryzykowne dla równowagi i przewidywalności, C nie odpowiada na pytanie właściciela.

Szczegóły: nowy licznik w stanie dyplomacji (gra/src/main.ts, dane pary), czynniki panelu w gra/src/game/diplomacy-factors.ts; format zapisu gry — zmiana wersji.

---

### Q116 — Koalicja przeciw graczowi: czy wrogie cywilizacje, które nie mają z graczem ani Zaufania, ani żadnych stosunków, mogą zawiązać sojusz i atakować wspólnie (poziomy Normalny i Trudny)

**Sytuacja w grze.** Dwie komputerowe cywilizacje mają zerowe Zaufanie i zerowe stosunki z graczem. Dziś każda działa osobno, a w razie wojny wypowiada ją silniejsza strona po kilku turach zerowego Zaufania. Nie ma żadnego mechanizmu wspólnej koalicji ani skoordynowanego ataku. Łatwy poziom pozostaje poza zakresem zlecenia.

**Cel.** Na Normalnym i Trudnym wrogie cywilizacje mogą się sprzymierzyć i zaatakować gracza razem, co daje groźnego przeciwnika. Gracz ma szansę to zauważyć, zareagować i uniknąć „niespodziewanego końca”.

**Dlaczego teraz.** To trzecia część zlecenia właściciela. Obecna dyplomacja nie ma tu żadnego pośredniego rozwiązania, więc trzeba zdecydować, jak mocno i od kiedy.

**Warianty**

**A — Koalicja ograniczona i uczciwa (Rekomendowane).**
- Co zobaczy gracz: dwie (najwyżej dwie) cywilizacje o zerowym Zaufaniu i zerowych stosunkach z graczem mogą zawiązać sojusz i razem wypowiedzieć wojnę, ale dopiero od zwykłego terminu pierwszych wojen między cywilizacjami (dziś od 40. tury). Gracz dostaje czytelne ostrzeżenie z zapasem kilku tur oraz widzi sojusz i jego powód w panelu. Koalicja rozpada się, gdy któraś strona zawrze z graczem pokój albo gdy przestaje spełniać warunki zerowego Zaufania. Reguły są takie same na Normalnym i Trudnym, ale Trudny proponuje sojusze chętniej (dzięki już istniejącemu mnożnikowi aktywności dyplomacji).
- Za: (1) groźne, a jednocześnie przewidywalne — gracz ma czas na reakcję; (2) nie łamie obecnych ograniczeń wojen (limit wojen w Kamieniu, opóźnienie do 40. tury); (3) zachowuje zasadę, że gracz nigdy nie jest atakowany „bez ostrzeżenia”.
- Przeciw: (1) może być zbyt łagodne dla doświadczonych graczy; (2) wymaga nowej logiki wyboru wspólnego celu i terminu wypowiedzenia; (3) część wspólnego ataku zależy od ścieżki wojskowej komputera, którą trzeba osobno sprawdzić.
- Konsekwencja implementacyjna: warunek koalicji (zerowe Zaufanie i zero stosunków z graczem, poziom Normalny albo Trudny), zawarcie sojuszu komputer–komputer (patrz Q114), wspólne wypowiedzenie wojny z odstępem kilku tur od ostrzeżenia, ostrzeżenie dla gracza, rozpad koalicji, teksty w panelu i w poradniku. Praca duża, dotyka dyplomacji komputera, pętli tury i interfejsu.
- Konsekwencja testowa: pomiar 60-turowych partii na Normalnym i Trudnym przed i po (ile koalicji, jak szybko przychodzi wojna, ile miast traci gracz), kontrola, że Łatwy pozostaje bez zmian, powtarzalność przebiegu, zapis i wczytanie gry. Nowe testy ostrzeżenia.

**B — Koalicja bez ograniczeń i bez zapowiedzi.**
- Co zobaczy gracz: dowolna liczba cywilizacji o zerowym Zaufaniu i zerowych stosunkach z graczem tworzy sojusz i atakuje razem natychmiast, bez ostrzeżenia. Gracz może nagle zostać zaatakowany przez kilka stron naraz.
- Za: (1) najsilniejsza presja i największe wyzwanie; (2) prosta reguła do opisania.
- Przeciw: (1) może być odbierane jako niesprawiedliwe — gracz nie ma czasu ani informacji, żeby zareagować; (2) łatwo prowadzi do „wspólnego dobijania” najsłabszego lub nowego gracza, szczególnie na Trudnym; (3) trudniej wyważyć w ramach istniejących limitów wojen.
- Konsekwencja implementacyjna: jak A, ale bez ostrzeżenia i bez limitu liczby uczestników; praca podobna, ale więcej ryzyka w balansie.
- Konsekwencja testowa: te same pomiary co A, z naciskiem na to, ile miast gracz traci w pierwszych 60 turach; wyniki mogą mocno wahać się między ziarnami.

**C — Tylko sojusz i wspólny wróg, bez koordynacji ataku.**
- Co zobaczy gracz: cywilizacje o zerowym Zaufaniu do gracza mogą zawrzeć sojusz i obie są z nim w wojnie, ale każda atakuje po swojemu, bez wspólnego terminu i celu. Gracz widzi sojusz w panelu, ale w praktyce różnica w grze jest niewielka.
- Za: (1) najmniejsze ryzyko dla równowagi; (2) mało nowego kodu.
- Przeciw: (1) nie daje „wspólnego ataku”, o który prosi właściciel; (2) łatwo przeoczyć, bo w praktyce niewiele zmienia.
- Konsekwencja implementacyjna: tylko warunek i zawarcie sojuszu; bez koordynacji. Praca średnia.
- Konsekwencja testowa: pomiar liczby koalicji bez wpływu na wyniki bitew; testy ostrzeżenia nie są potrzebne.

**Rekomendacja: A (Rekomendowane).** Realizuje prośbę właściciela o wspólny atak na Normalnym i Trudnym, ale w uczciwej formie: z ostrzeżeniem, z limitem uczestników, od ustalonej tury i z możliwością rozpadu koalicji. Dzięki temu przeciwnik jest groźny, ale nie „zabija” gracza bez szansy na reakcję. Pasuje do osi projektu: żywszy świat bez pozbawiania gracza kontroli.

Szczegóły: gra/src/main.ts ok. l. 12445–12530 (wojna po serii tur zerowego Zaufania, silniejsza strona wypowiada, gracz nigdy automatycznie); gra/src/game/war-rules-multiwar.ts i gra/data/war-rules-params.json (opóźnienie do 40. tury, limit wojen w Kamieniu); gra/src/game/ai.ts ok. l. 666 (aktywność dyplomacji: łatwy 0,8, normalny 1,0, trudny 1,25). Powiązane zadania: „nóż w plecy” (#432) i pomiar sojuszy (#434).