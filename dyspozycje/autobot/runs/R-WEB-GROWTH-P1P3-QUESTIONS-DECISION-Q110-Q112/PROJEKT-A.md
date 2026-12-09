# Pytania do właściciela Q110–Q112 — Projektant A (oś: uczciwość rozgrywki i trudność)

Temat źródłowy: R-WEB-GROWTH-ACTIVE-PLAYER-VS-AI-GAP-MEASURE-Q1 (wraz z poprzednim pomiarem R-WEB-GROWTH-SAME-SIZE-CITY-PLAYER-VS-AI-CAUSE-DIAG-Q1).
Status: PROJEKT do turnieju, nie zadawać właścicielowi przed Sędzią. Kolejność pytań: Q110, Q111, Q112; każde to osobna decyzja.

## Wspólny kontekst (do przeczytania przed pytaniami)

Miasto komputera rośnie szybciej niż miasto gracza o tej samej wielkości. W grze gracz widzi to w panelu miasta jako wskaźnik „Wzrost %”. W tekście niżej „punkt wzrostu” znaczy 1 punkt procentowy tego wskaźnika na turę.

Co zmierzono (czterdzieści tur, cztery różne światy gry, gra Egiptem):
- Gracz, który nic nie buduje i ma jedno miasto: komputer jest szybszy o ok. 13 punktów wzrostu na turę.
- Gracz aktywny (2–3 miasta, buduje, ma włączone „Korzystaj z zapasów”), najwyższy poziom trudności: komputer szybszy o ok. 8 punktów wzrostu na turę (zależnie od świata od 7 do 10). Przy tej samej wielkości miasta oznacza to np. ok. 5 wobec ok. 14 u gracza pasywnego (przykład z pomiaru pasywnego).
- Ten sam pomiar na poziomie Normalnym: ok. 6 punktów (tylko dwa światy).
- Z tych ok. 8 punktów ok. 3 to zamierzona premia samego poziomu trudności; o nią nie pytamy.

Pytamy o trzy inne, zamierzone przewagi komputera. Uczciwie o granicach pomiaru:
- Nie ma pomiaru, który wyłączałby każdą z nich osobno w grze. Nie umiemy więc podać, ile punktów wzrostu daje każda z nich, ani procentowego udziału.
- Podane niżej liczby to górne oszacowania albo obserwacje, w których działa kilka rzeczy naraz. To nie są ustalone przyczyny.
- Pomiar aktywnego gracza prowadził automat, a nie człowiek. Miał też odstępstwa od najtrudniejszych ustawień (koszt jednostek normalny, a nie najwyższy). Wynik jest więc przybliżeniem realnej gry.

---

## R-WEB-GROWTH-ACTIVE-PLAYER-VS-AI-GAP-MEASURE-Q1 · Q110

**Pytanie: Czy ustawienie „Korzystaj z zapasów” (żywność w magazynie pokrywa racje miasta) ma być domyślnie włączone u gracza, tak jak komputer zawsze z niego korzysta?**

**Sytuacja.** Komputer zawsze wydaje żywność z magazynu na wyżywienie miast. Gracz domyślnie dostaje racje wyłącznie z bieżącej produkcji, a magazyn leży nieużyty, dopóki sam nie znajdzie i nie włączy tego ustawienia. W teście, w którym gracz niczego nie budował i miał jedno miasto, samo włączenie tego ustawienia dawało graczowi ok. 0,8 punktu wzrostu na turę więcej. Zapas żywności spadał wtedy z ok. 45 do ok. 3. Przy najwyższym koszcie wojska miasto gracza o 5 i więcej mieszkańcach malało o ok. 1,5 punktu na turę mimo ok. 99 sztuk żywności w magazynie. Po włączeniu ustawienia rosło o ok. 0,8 punktu.
W pomiarze gracza aktywnego ustawienie było włączone od pierwszej tury. Nawet wtedy żywność zostawała przewagą komputera (ok. 1,7 punktu z ok. 8 na turę), a po 16. turze przewaga rosła. Przyczyny po 16. turze nie rozdzielono: konkurują wyczerpany magazyn gracza i rozwiązywanie jego wojska (patrz Q112).

**Cel.** Rozstrzygnąć, czy domyślne zasady żywności mają być takie same dla gracza i komputera. Ten sam początek rozgrywki nie powinien zależeć od tego, czy gracz zna ukryte ustawienie.

**Dlaczego teraz.** Pomiar gracza aktywnego jest gotowy. Wiemy już, że ustawienie samo nie zamyka luki. Wiemy też, że u gracza, który go nie włączy, miasto może rosnąć wolniej albo nawet maleć przy pełnym magazynie. To najtańsza zmiana, która dotyka uczciwości od pierwszej tury gry.

**A. Włączone domyślnie (Rekomendowane).**
- Gracz zobaczy: od pierwszej tury racje liczone z magazynu jak u komputera. Miasta rosną szybciej (w teście z jednym miastem ok. 0,8 punktu na turę). Magazyn żywności szybko się wyczerpuje.
- Za: równe zasady żywności od pierwszej tury. Gracz nie musi znać ukrytego ustawienia.
- Za: znika przypadek, w którym miasto gracza maleje przy pełnym magazynie.
- Przeciw: gracz traci bufor żywności na kryzys (głód, wojna, oblężenie). Magazyn w teście schodził do prawie zera.
- Przeciw: kto grał dotychczas z ustawieniem wyłączonym, zobaczy inną grę. Czy zmiana obejmie też wczytywane zapisy, trzeba rozstrzygnąć przy wdrożeniu.
- Konsekwencja implementacyjna: mała, zmiana wartości domyślnej tego ustawienia dla nowych gier. Ewentualnie jeszcze zgodność ze starymi zapisami.
- Konsekwencja testowa: zmienią się kontrole domyślnych ustawień nowej gry i kontrole automatycznego wyżywienia miasta. Skutek dla szybkości wzrostu aktywnego gracza trzeba osobno zmierzyć. Dziś NIE ZMIERZONO.

**B. Zostaje wyłączone (obecny stan).**
- Gracz zobaczy: bez zmian. Bezpieczny bufor żywności, ale tylko dla kogoś, kto sam zdecyduje inaczej.
- Za: żadnej zmiany, żadnego ryzyka dla zapisów.
- Za: gracz ma bufor na kryzys bez dodatkowej uwagi.
- Przeciw: asymetria zasad od pierwszej tury zostaje. Komputer zawsze korzysta z magazynu, gracz nie.
- Przeciw: początkujący gracz nie zrozumie, dlaczego jego miasto rośnie wolniej mimo pełnego magazynu.
- Konsekwencja implementacyjna: brak.
- Konsekwencja testowa: bez zmian.

**C. Zostaje wyłączone, ale gra jasno ostrzega, gdy żywność leży nieużyta, a miasto rośnie wolniej lub maleje.**
- Gracz zobaczy: komunikat w panelu miasta z podpowiedzią włączenia ustawienia. Wzrost się nie zmienia, dopóki gracz sam nie zareaguje.
- Za: gracz decyduje świadomie, a ukryty mechanizm przestaje być ukryty.
- Za: małe ryzyko dla balansu.
- Przeciw: różnica zasad od pierwszej tury zostaje. Gracz musi wykonać dodatkowy krok.
- Przeciw: nowy komunikat do utrzymania w grze. Może go irytować, jeśli gracz celowo trzyma zapas.
- Konsekwencja implementacyjna: średnia, nowy komunikat w panelu miasta z warunkiem wyświetlania.
- Konsekwencja testowa: nowa kontrola komunikatu. Reszta bez zmian.

**Rekomendacja: A.** Komputer korzysta z magazynu zawsze, więc równość zasad ma tu największy sens. Dopóki ustawienie jest ukryte, wynik zależy od wiedzy gracza, a nie od jego decyzji w grze. Zmiana jest mała i odwracalna, bo gracz nadal może wyłączyć ustawienie. Ryzyko to wyczerpany magazyn: skutek dla aktywnego gracza NIE ZMIERZONO osobno. Jeśli ważniejsze od równości jest bezpieczeństwo bufora, wybierz C.

Szczegóły: tryb bilansu racji z przepływu i ustawienie „Korzystaj z zapasów”; porównania wariantów B i C oraz X i Cw w raporcie diagnostycznym; pomiar aktywnego gracza (seria C), składnik racji. Pytanie Q109 (ostrzeżenie o skarbcu) jest osobne i go nie dubluje.

---

## R-WEB-GROWTH-ACTIVE-PLAYER-VS-AI-GAP-MEASURE-Q1 · Q111

**Pytanie: Czy komputer ma nadal dostawać o 10 punktów więcej zadowolenia z kultury i religii niż gracz?**

**Sytuacja.** Od decyzji właściciela z 27 listopada komputer ma w kulturze i religii granice szersze o 10 punktów zadowolenia. W rozbiciu szczęścia miasta widać to jako „Kultura” 16 wobec 6 u gracza (w każdym z czterech światów). Wyższe zadowolenie przekłada się na szybszy wzrost miasta. Ocena górna dla samej kultury to ok. 1,5 punktu wzrostu na turę z ok. 8 całej luki. Przypisanie do religii i oba razem nie są zgodne z pozostałymi danymi, bo przekraczają cały zmierzony wkład szczęścia (NIE ZMIERZONO osobno). Nie wiadomo też, czy różnicę dają same „+10” na starcie komputera, czy ogólnie wyższa kultura jego miast (średnio 27 wobec 7 u gracza).

**Cel.** Rozstrzygnąć, czy ta przewaga ma pozostać elementem trudności, czy komputer ma tu grać na takich samych zasadach jak gracz.

**Dlaczego teraz.** Mamy pierwszy pomiar aktywnego gracza i wiemy, że to jedna z trzech zamierzonych przewag. Zmiana jest tania w danych, ale jej skutek dla wzrostu komputera nie był mierzony.

**A. Zostaje +10 (obecny stan) (Rekomendowane).**
- Gracz zobaczy: bez zmian. Komputer nadal rośnie szybciej, w tym przez wyższe zadowolenie.
- Za: zgodne z decyzją właściciela z 27 listopada. Komputer pozostaje wyraźnym przeciwnikiem na wysokim poziomie trudności.
- Za: zero pracy i zero ryzyka dla wyważenia gry.
- Przeciw: przewaga komputera w zadowoleniu zostaje. To zamierzona asymetria, ale ktoś może ją odczuwać jako nieuczciwą.
- Przeciw: luka wzrostu nie maleje (górne oszacowanie dla kultury ok. 1,5 punktu na turę).
- Konsekwencja implementacyjna: brak.
- Konsekwencja testowa: bez zmian.

**B. Obniżyć do +5.**
- Gracz zobaczy: komputer nadal lepszy w kulturze i religii, ale o połowę mniej. Wzrost jego miast nieco wolniejszy (jak bardzo: NIE ZMIERZONO).
- Za: część asymetrii znika, a komputer zachowuje przewagę.
- Za: kompromis między uczciwością a trudnością.
- Przeciw: wartość +5 jest nowa i nigdzie nie była mierzona. Trzeba ją osobno sprawdzić.
- Przeciw: zmienia wcześniejszą decyzję właściciela bez pomiaru jej skutku.
- Konsekwencja implementacyjna: mała, zmiana granic zadowolenia komputera w danych (kultura i religia).
- Konsekwencja testowa: zmienią się oczekiwane wartości kontroli kultury i religii komputera. Do tego nowy pomiar wzrostu po zmianie.

**C. Wyrównać do zera (usunąć przewagę).**
- Gracz zobaczy: kultura i religia działają tak samo dla obu stron. Komputer rośnie wolniej niż dziś (o ile: NIE ZMIERZONO, górna granica ok. 1,5 punktu dla kultury).
- Za: pełne równe zasady w zadowoleniu. Reguła prosta do wyjaśnienia graczowi.
- Za: znika jeden z trzech zamierzonych powodów luki.
- Przeciw: komputer słabszy. Zmienia wyważenie całej gry, a nie tylko wzrostu miast.
- Przeciw: unieważnia decyzję właściciela z 27 listopada. Pozostałe przewagi poziomu trudności (ok. 3 punkty z 8) zostają.
- Konsekwencja implementacyjna: mała, usunięcie dodatku w danych zadowolenia komputera.
- Konsekwencja testowa: zmienią się kontrole kultury i religii komputera. Nowy pomiar balansu po zmianie.

**Rekomendacja: A.** Ta przewaga jest zamierzona i niewielka na tle całej luki (górne oszacowanie ok. 1,5 punktu z ok. 8). Zmiana do +5 lub 0 byłaby ruchem bez pomiaru skutku. Jeśli twoim priorytetem jest całkowite równe traktowanie obu stron, wybierz C.

Szczegóły: wcześniejsza decyzja o +10 dla komputera (temat R-WEB-CULT-REL-AI-PLUS10-Q1); linie „Kultura” i „Religia” w rozbiciu szczęścia miasta; składnik szczęścia w rozbiciu luki aktywnego gracza.

---

## R-WEB-GROWTH-ACTIVE-PLAYER-VS-AI-GAP-MEASURE-Q1 · Q112

**Pytanie: Czy komputer ma nadal nie płacić za utrzymanie wojska do 40. tury, skoro gracz płaci od 16. tury?**

**Sytuacja.** Od decyzji właściciela z 22 listopada komputer przez pierwsze 40 tur nie płaci za utrzymanie jednostek (ani złotem, ani żywnością, ani surowcami). Gracz ma darmowe utrzymanie tylko do 15. tury. Od 16. tury zaczyna płacić.
W pomiarze gracza aktywnego (2–3 miasta, po jednej jednostce wojskowej na miasto) w każdym z sześciu przebiegów (4 na najwyższym poziomie trudności, 2 na normalnym) gra między 16. a 19. turą nie pozwalała zakończyć tury z powodu skarbca. Wyjściem było podniesienie podatku i rozwiązanie 4–5 jednostek. W jednym świecie przy pełnej budowie nie było wyjścia: bankructwo w turach 16–17. W wcześniejszym teście przy najwyższym koszcie jednostek ta blokada dotknęła 3 z 4 światów (od 18.–22. tury).
Tempo wzrostu komputera względem gracza rośnie po 16. turze (z ok. 4 do ok. 9 punktów wzrostu na turę u aktywnego gracza). Zgadza się to z hipotezą o darmowym wojsku komputera, ale równie dobrze mogą to tłumaczyć wyczerpany magazyn gracza i jego rozwiązana armia. Ile z tego daje samo darmowe utrzymanie komputera, NIE ZMIERZONO.

**Cel.** Rozstrzygnąć, czy okno bez opłat ma być równe dla obu stron i w którą stronę.

**Dlaczego teraz.** Pomiar pokazał, że gracz aktywny ma tu twardą barierę (6 z 6 przebiegów) po 16. turze, a komputer jej nie ma. To jedyne z trzech pytań, w którym asymetria widocznie ogranicza samą możliwość grania.

**A. Zostaje bez zmian (gracz płaci od tury 16, komputer od 41).**
- Gracz zobaczy: bez zmian. Po 15. turze musi ograniczyć wojsko albo podnieść podatki, a komputer trzyma całą armię.
- Za: zgodne z decyzją z 22 listopada. Komputer ma czas na rozwój wojska i jest groźnym przeciwnikiem.
- Za: zero pracy.
- Przeciw: gracz uderza w blokadę końca tury i musi rozwiązywać jednostki, których komputer nie musi. Asymetria jest widoczna.
- Przeciw: w przypadku najwyższego kosztu jednostek miasto gracza może maleć mimo pełnego magazynu.
- Konsekwencja implementacyjna: brak.
- Konsekwencja testowa: bez zmian.

**B. Gracz też nie płaci do 40. tury (równe okno dla obu stron) (Rekomendowane).**
- Gracz zobaczy: brak opłat za wojsko do 40. tury jak komputer. Blokada tur 16–19 znika. Gracz zachowuje armię i nie traci żywności na jej utrzymanie.
- Za: równe zasady dla obu stron w pierwszych 40 turach. Znika twarda blokada widoczna w pomiarze.
- Za: gracz może prowadzić swobodniejszą wojnę wcześniej. Jeśli luka po 16. turze wynika z utrzymania armii, powinna się zmniejszyć (NIE ZMIERZONO).
- Przeciw: gra jest łatwiejsza we wczesnych 40 turach, bo koszt armii znika. Zmienia to wyważenie wczesnej gry, a nie tylko wzrostu.
- Przeciw: blokada może przesunąć się na turę 41 (wtedy opłaty zaczyna płacić też komputer). Tego NIE ZMIERZONO. Zmienia też wcześniejszą decyzję o oknie gracza.
- Konsekwencja implementacyjna: mała, wydłużenie okna bez opłat dla gracza w danych (okno gracza z 15 do 40 tur).
- Konsekwencja testowa: zmienią się kontrole okna darmowego utrzymania gracza. Potrzebny nowy pomiar z płaceniem od 41. tury.

**C. Komputer płaci od 16. tury jak gracz (równe okno krótkie).**
- Gracz zobaczy: komputer od 16. tury ponosi te same koszty armii. Prawdopodobnie mniejsza i wolniej rosnąca armia przeciwnika w środkowej grze. Gracz nadal ma blokadę 16–19, bo jego własne koszty się nie zmieniają.
- Za: równe zasady, a przewagi komputera jest mniej do wyjaśniania.
- Za: komputer mierzy się z tym samym ograniczeniem co gracz.
- Przeciw: nie usuwa blokady końca tury po stronie gracza. Gracz nadal musi rozwiązywać jednostki.
- Przeciw: komputer słabszy we wcześniejszej grze. Zmienia wyważenie wojny i cofa decyzję z 22 listopada, której celem było wzmocnienie komputera. Skutek NIE ZMIERZONO.
- Konsekwencja implementacyjna: mała, skrócenie okna darmowego utrzymania komputera w danych.
- Konsekwencja testowa: zmienią się kontrole okna darmowego utrzymania komputera. Konieczny nowy pomiar siły i wzrostu komputera.

**Rekomendacja: B.** Tylko ta opcja usuwa zmierzoną w 6 z 6 przebiegów blokadę po stronie gracza i przy okazji wyrównuje zasady. Nie wiadomo, ile z luki wzrostu to usunie (NIE ZMIERZONO), więc rekomendacja opiera się na uczciwości i grywalności, a nie na wzroście. Jeśli ważniejsza jest zachowana trudność wczesnej gry, wybierz A i rozwiąż problem ostrzeżeniem o skarbcu (osobne Q109). Do rozważenia przed decyzją: czy akceptujesz, że blokada może wrócić w 41. turze.

Szczegóły: okno darmowego utrzymania komputera do 40. tury oraz okno łaski gracza do 15. tury (decyzja z 22 listopada); okres T16–T19 i podział na fazy w raporcie pomiaru aktywnego gracza (seria C i seria N); porównanie do wyniku diagnostycznego przy najwyższym koszcie jednostek. Powiązane, ale osobne: pytanie Q109 o ostrzeżenie o skarbcu.
