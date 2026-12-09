# Pytania Q110–Q112 — projekt B (minimum ryzyka i pracy, możliwie najmniej zmian balansu naraz)

Założenia projektu: każde pytanie to jedna decyzja. Żadne pytanie nie wymaga zmiany liczb balansu w tej samej chwili co drugie. Pominąłem warianty „komputer płaci jak gracz” i „wyrównaj premię komputera do zera”. Osłabiają przeciwnika i zmieniają najwięcej naraz, a nie mamy jeszcze pomiaru, ile która przewaga naprawdę daje.

---

## Q110 · R-WEB-GROWTH-ACTIVE-PLAYER-VS-AI-GAP-MEASURE-Q1 · P1 — „Korzystaj z zapasów”: czy graczowi pomóc w jego włączeniu?

**Sytuacja.** Komputer zawsze zjada żywność z magazynu miasta, gdy to pomaga miastu rosnąć. Gracz musi sam włączyć ustawienie miasta „Korzystaj z zapasów”, a domyślnie jest ono wyłączone. W naszych testowych grach pasek wzrostu miasta komputera napełniał się w każdej turze szybciej niż pasek miasta gracza o tej samej wielkości:
- o około 13 punktów procentowych, gdy gracz tylko stał i nic nie robił;
- o około 8 punktów procentowych, gdy gracz grał aktywnie (3 miasta, budowa, ustawienie włączone od startu).

W tym samym porównaniu część różnicy wynikająca z żywności spadła z około 5,6 do około 1,7 punktu na turę. Zmieniło się jednak naraz kilka rzeczy: ustawienie, budynki, liczba miast i garnizon. Ile daje samo ustawienie, NIE ZMIERZONO. W teście z jednym miastem samo ustawienie zmieniało wzrost o około 0,8 punktu na turę, a zapas żywności spadał z około 45 do około 3.

**Cel.** Zdecydować, czy gracz, który nie wie o ustawieniu, ma dostać pomoc, bez ruszania samej siły wzrostu.

**Dlaczego teraz.** Pomiar gracza aktywnego jest gotowy, więc decyzja nie musi już czekać na dane. Wiadomo też, że ta jedna rzecz nie tłumaczy całej luki.

**A. Bez zmian, najpierw osobny pomiar samego ustawienia.**
- Co zobaczy gracz: nic się nie zmienia.
- Za: zero ryzyka dla balansu. Decyzja o zmianie dostanie liczbę zamiast domysłu.
- Przeciw: gracze, którzy nie znają ustawienia, nadal rosną wolniej. Odpowiedź na pytanie dojdzie dopiero po kilku godzinach pomiarów.
- Konsekwencja implementacyjna: brak zmian w grze. Pomiar na kopii testowej poza repozytorium (kilka godzin automatycznych przebiegów).
- Konsekwencja testowa: żadne testy gry się nie zmieniają.

**B. Podpowiedź w panelu miasta, bez zmiany wzrostu (Rekomendowane).** Gdy w magazynie leży żywność, ustawienie jest wyłączone, a miasto przez to nie rośnie, panel pokazuje krótką wskazówkę: „Włącz Korzystaj z zapasów”.
- Co zobaczy gracz: komunikat tylko wtedy, gdy ustawienie naprawdę by pomogło. Wzrost i domyślne ustawienia bez zmian.
- Za: gracz dowiaduje się o ustawieniu i sam decyduje, więc bufor na kryzys zostaje w jego rękach. Zmiana nie dotyka balansu.
- Przeciw: kolejny komunikat do utrzymania i do opisania w poradniku. Kto komunikat zignoruje, rośnie jak dziś.
- Konsekwencja implementacyjna: warunek i komunikat w panelu miasta oraz teksty (praca średnia, jedna część gry).
- Konsekwencja testowa: nowy test pojawiania i znikania komunikatu. Testy wzrostu i zapisów bez zmian.

**C. Ustawienie domyślnie włączone w nowych grach** (gracz może je wyłączyć, stare zapisy bez zmian).
- Co zobaczy gracz: miasta rosną szybciej od pierwszej tury bez żadnej akcji. Zapas żywności w magazynie topnieje do kilku sztuk (w testach z włączonym ustawieniem około 5 sztuk u gracza przy około 350 u komputera po 17 turach).
- Za: luka pasywnego gracza zamyka się od razu. Reguła jest prosta i taka sama jak u komputera.
- Przeciw: gracz traci domyślny bufor żywności na kryzys i głód. Zmienia się balans każdej nowej gry naraz, a nie wiemy, o ile.
- Konsekwencja implementacyjna: zmiana wartości domyślnej w nowej grze i w kreatorze (mała).
- Konsekwencja testowa: testy domyślnych ustawień i kreatora. Pomiary wzrostu pasywnego gracza trzeba powtórzyć od nowa.

**Rekomendacja: B (Rekomendowane).** Pomaga tym, którzy nie znają ustawienia, nic nie zmienia w liczbach wzrostu i jest tania. Wariant C ma sens dopiero, gdy wariant A pokaże, ile samo ustawienie naprawdę daje.

Szczegóły: raport pomiaru gracza aktywnego (rozbicie składników luki: racja B 3,76 → C 1,13 przed tempem); test jednego miasta w raporcie diagnostycznym R-WEB-GROWTH-SAME-SIZE-CITY-PLAYER-VS-AI-CAUSE-DIAG-Q1 (P1). Zapas gracza 4,7 vs komputera 347,2: tabela w analiza-glowna-B-C-N.md.

---

## Q111 · R-WEB-GROWTH-ACTIVE-PLAYER-VS-AI-GAP-MEASURE-Q1 · P2 — Premia komputera w kulturze i religii: co z nią zrobić?

**Sytuacja.** Komputer startuje z dodatkowymi 10 punktami zadowolenia z linii „Kultura” i 10 z linii „Religia”. W naszych grach w każdej z 4 partii wyglądało to tak: komputer 16 punktów, gracz 6 w każdej z tych dwóch linii. Zadowolenie przyspiesza wzrost miasta, mniej więcej o 1 punkt procentowy paska wzrostu na turę za każde 10 punktów (bez tempa; ze „Wzrostem ludności: wysoki” ok. 1,5). Górna granica wpływu to więc około 1,5 punktu na turę za jedną linię i około 3 punktów za obie, z całej różnicy około 8. Ta górna granica jest jednak niespójna z danymi: obie linie razem przekraczają całą zmierzoną część „zadowolenia” w różnicy. Prawdziwy udział premii jest więc mniejszy lub niewiadomy. Jaki dokładnie, NIE ZMIERZONO. Nie wiadomo też, ile wyższej kultury komputera (średnio 27 przy 7 u gracza) pochodzi z samej premii.

**Cel.** Zdecydować, czy ruszać premię komputera przed tym, jak będziemy znać jej realny wpływ.

**Dlaczego teraz.** Premia to wcześniejsza, świadoma decyzja właściciela (27 listopada), więc nie zmieniamy jej na podstawie oszacowania górnego. Pomiar dopiero pokaże, czy w ogóle jest o co się spierać.

**A. Nic nie zmieniać teraz, najpierw jeden pomiar z wyłączoną premią w kopii testowej (Rekomendowane).**
- Co zobaczy gracz: żadnej zmiany w grze.
- Za: zero ryzyka dla balansu. Dostaniemy prawdziwą liczbę zamiast „do 3 punktów”.
- Przeciw: odpowiedź dopiero po pomiarze, kilka godzin automatycznych przebiegów. Luka w tym czasie zostaje.
- Konsekwencja implementacyjna: brak zmian w grze, tylko kopia testowa poza repozytorium. Ten sam pomiar może objąć też Q112.
- Konsekwencja testowa: żadne testy gry się nie zmieniają.

**B. Premia zostaje tylko na poziomie trudności „Trudny”, na łatwiejszych poziomach znika.**
- Co zobaczy gracz: na Trudnym bez zmian. Na łatwiejszych poziomach komputer rośnie nieco wolniej (w najlepszym razie o 1,5–3 punkty z około 6 różnicy na Normalnym, górne oszacowanie).
- Za: najtwardszy poziom pozostaje twardy. Łatwiejsze poziomy dostają uczciwszą różnicę, a Trudny zmieniamy bez ruszania całej gry.
- Przeciw: reguła zależna od poziomu trudności to kolejny wyjątek do opisania. Skutek NIE ZMIERZONO, więc możemy zepsuć poziom Normalny bez pewności, że premia go zaburzała.
- Konsekwencja implementacyjna: warunek poziomu trudności przy nadawaniu premii komputerowi (mała do średniej: dane zadowolenia i jedno miejsce w kodzie).
- Konsekwencja testowa: testy kultury i religii komputera na poziomach łatwiejszych zmieniają oczekiwane wartości. Pomiary Normalnego trzeba powtórzyć.

**C. Gracz dostaje takie same +10 w jednej linii („Kultura”), komputer bez zmian.**
- Co zobaczy gracz: więcej zadowolenia w miastach od początku, szybszy wzrost. Komputer bez zmian.
- Za: nie osłabiamy przeciwnika i nie zmieniamy jego zachowania. Różnica kurczy się o górne oszacowanie około 1,5 punktu.
- Przeciw: gracz ma łatwiej, więc zadowolenie może też zmienić częstość buntów (NIE ZMIERZONO). Zmieniamy balans po stronie gracza bez znajomości realnego wpływu premii.
- Konsekwencja implementacyjna: nowa premia startowa gracza w danych zadowolenia, opis w interfejsie (średnia).
- Konsekwencja testowa: testy zadowolenia gracza i buntów, pomiary wzrostu do powtórzenia.

**Rekomendacja: A (Rekomendowane).** Według kontroli końcowej oszacowanie jest górną granicą niezgodną z resztą danych. Zmiana balansu na jego podstawie to zgadywanie. Pomiar kosztuje tylko czas i niczego w grze nie ruszy.

Szczegóły: linie „Kultura (udział własnej 100%)” i „Religia (udział własnej 100%)” w rozbiciu szczęścia miasta; wynik składnika szczęścia C = +1,31 przed tempem. Nachylenie 0,097 punktu na punkt szczęścia. Decyzja z 27 listopada: granice zadowolenia komputera w danych.

---

## Q112 · R-WEB-GROWTH-ACTIVE-PLAYER-VS-AI-GAP-MEASURE-Q1 · P3 — Darmowe utrzymanie wojska: czy gracz powinien płacić wcześniej niż komputer?

**Sytuacja.** Komputer do 40. tury nie płaci za utrzymanie swoich jednostek (złoto ani żywność). Gracz przestaje być zwolniony po 16. turze. Różnica wzrostu miast rośnie dokładnie wtedy:
- gracz aktywny: około 4 punktów procentowych na turę w turach 5–16 i około 9 punktów w turach 17–40;
- poziom Normalny: z minus 3 (gracz rośnie szybciej) do plus 7.

Skok jest zgodny z darmowym wojskiem komputera, ale występuje też u gracza pasywnego, więc ile z niego to wojsko, a ile zwykłe rośnięcie miast, NIE ZMIERZONO. Osobno zaobserwowaliśmy problem po stronie gracza: w każdej z 4 gier na Trudnym i 2 na Normalnym między 16. a 19. turą gracz z 3 miastami nie mógł zakończyć tury z powodu skarbca. Musiał podnieść podatek i rozwiązać 4–5 jednostek, a w jednej grze z pełną budową zbankrutował. (Zapowiedź tego problemu to już osobna, rozstrzygnięta sprawa Q109. To pytanie dotyczy tego, kto i do kiedy płaci.)

**Cel.** Zdecydować, czy ruszać terminy opłat bez znajomości, ile ten wpływ naprawdę daje.

**Dlaczego teraz.** Terminy 16 i 40 to wcześniejsze decyzje właściciela (22 listopada), ale gracz właśnie w tym oknie traci jednostki i bywa blokowany. Możemy złagodzić tylko tę część, nie ruszając balansu komputera.

**A. Bez zmian, najpierw pomiar z płaceniem komputera w kopii testowej (Rekomendowane).**
- Co zobaczy gracz: żadnej zmiany w grze.
- Za: zero ryzyka dla balansu. Rozdzieli darmowe wojsko od zwykłego rośnięcia miast. Ten sam pomiar co w Q111.
- Przeciw: gracz nadal trafia na blokadę skarbca w 16.–19. turze (poza zapowiedzią z Q109). Odpowiedź dopiero po pomiarze.
- Konsekwencja implementacyjna: brak zmian w grze, kopia testowa poza repozytorium.
- Konsekwencja testowa: żadne testy gry się nie zmieniają.

**B. Gracz płaci stopniowo: w 16. turze zaczyna od zera, w 40. płaci całość.** Komputer bez zmian.
- Co zobaczy gracz: brak nagłej ściany w 16. turze, koszty rosną płynnie. Od 40. tury obie strony płacą tyle samo.
- Za: usuwa skok kosztów i blokady skarbca bez ruszania komputera. Używa tylko terminów, które już istnieją (16 i 40).
- Przeciw: reguła trudniejsza do opisania (dwa terminy i rosnąca opłata). Gracz zyskuje częściowo na wzroście między 16. a 40. turą, więc część luki zamyka się bez pomiaru, ile.
- Konsekwencja implementacyjna: opłata gracza rosnąca liniowo w danych tury i jedno miejsce w kodzie, plus opis w panelu i poradniku (średnia).
- Konsekwencja testowa: testy opłat i okna zwolnienia gracza, pomiary wzrostu i skarbca w 16.–40. turze do powtórzenia.

**C. Gracz zwolniony z opłat za wojsko do 40. tury, jak komputer.**
- Co zobaczy gracz: koszty armii pojawiają się dopiero w 40. turze, miasta nie maleją przez utrzymanie.
- Za: pełna symetria z komputerem. Kłopot ze skarbcem w 16.–19. turze znika.
- Przeciw: problem nie znika, tylko przesuwa się na 40. turę, gdy gracz ma większą armię i płaci całość naraz. Gracz zyskuje przewagę, której komputer po 40. turze nie ma.
- Konsekwencja implementacyjna: zmiana terminu w danych gracza (mała).
- Konsekwencja testowa: testy okna zwolnienia gracza. Pomiary 16.–40. tury do powtórzenia od nowa.

**Rekomendacja: A (Rekomendowane).** Wniosek, że darmowe wojsko komputera tłumaczy skok, to wyjaśnienie konkurencyjne, nieodseparowane. Zmiana terminów bez pomiaru ryzykuje przesunięcie problemu zamiast jego usunięcia (wariant C) albo nową, niezmierzoną regułę (wariant B). Pomiar jest bezpieczny dla gry.

Szczegóły: okresy tur 16/17 w raporcie okresy-T16-T17.md; składnik racji w seriach C, N i B; blokada skarbca w obserwacjach rozgrywki; wcześniejsza decyzja o oknie darmowego utrzymania komputera (22 listopada).

---

## Podsumowanie rekomendacji

- Q110: B (podpowiedź w panelu miasta).
- Q111: A (najpierw pomiar).
- Q112: A (najpierw pomiar).

Jeśli właściciel wybierze A w Q111 i Q112, wystarczy jeden wspólny pomiar. Wyłączamy w kopii testowej poza repozytorium po kolei: premię kultury komputera i darmowe wojsko. W Q110 ten sam pomiar może objąć samo ustawienie zapasów. Pomiar to kilka godzin automatycznych przebiegów, bez zmian kodu gry.