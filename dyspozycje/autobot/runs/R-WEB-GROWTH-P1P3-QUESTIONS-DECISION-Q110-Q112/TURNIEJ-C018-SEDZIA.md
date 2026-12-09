# Pytania do właściciela Q110–Q112 (wersja końcowa po turnieju)

## Ocena obu projektów (5 zdań)

Projekt A trzyma się struktury z zasad (warianty różnią się skutkiem dla gry, są za i przeciw, konsekwencje, rekomendacja), a liczby zgadzają się z raportami. Psują go dwa miejsca: niezrozumiałe porównanie „ok. 5 wobec ok. 14" oraz twierdzenie, że wariant „gracz nie płaci do 40. tury" zlikwiduje blokadę końca tury, którego nikt nie mierzył. Projekt B uczciwiej zaznacza, czego nie zmierzono, i słusznie pomija warianty, które tylko osłabiają komputer. Jego warianty „najpierw pomiar" opisują jednak sposób pracy, a nie skutek dla gry, a w opisach pojawia się żargon („kopia testowa poza repozytorium", „przed tempem", „nachylenie"), więc nie spełnia sprawdzianu zasad. Wersja końcowa bierze strukturę i trzy realne warianty skutku z A, uczciwość co do niezmierzonych liczb i pomysł „podpowiedzi" lub „stopniowej opłaty" z B, a pomiary izolujące przeniesione są do uwag dla orkiestratora, bo to decyzja inżynierska, a nie właściciela.

## Wspólny kontekst (do przeczytania przed pytaniami)

Miasto komputera rośnie szybciej niż miasto gracza o tej samej wielkości. W tekście „punkt wzrostu" znaczy 1 procent paska wzrostu miasta w jednej turze.

Co zmierzono (40 tur, cztery różne światy, gra Egiptem):
- Gracz, który nic nie buduje i ma jedno miasto: komputer jest szybszy o ok. 13 punktów wzrostu na turę.
- Gracz aktywny (2–3 miasta, buduje, ma włączone „Korzystaj z zapasów"), najwyższy poziom trudności: komputer szybszy o ok. 8 punktów na turę (zależnie od świata od 7 do 10).
- Ten sam pomiar na poziomie Normalnym: ok. 6 punktów (tylko dwa światy).
- Z tych ok. 8 punktów ok. 3 to zamierzona premia samego poziomu trudności. O nią nie pytamy.

Pytamy o trzy inne, zamierzone przewagi komputera. Granice pomiaru:
- Nie ma pomiaru, który wyłączałby każdą z tych przewag osobno. Nie wiemy więc, ile punktów wzrostu daje każda z nich. Podane liczby to górne oszacowania albo obserwacje, w których działa kilka rzeczy naraz, a nie ustalone przyczyny.
- Pomiar aktywnego gracza prowadził automat, a nie człowiek. Koszt utrzymania jednostek był ustawiony na normalny, a nie na najwyższy, bo przy najwyższym gra w części światów w ogóle nie pozwalała zakończyć tury. Wynik jest przybliżeniem realnej gry.

Uwaga: pytanie o ostrzeżenie przed blokadą końca tury (Q109) jest już rozstrzygnięte (odpowiedź A) i nie powtarzamy go tutaj.

---

## R-WEB-GROWTH-ACTIVE-PLAYER-VS-AI-GAP-MEASURE-Q1 · Q110

**Pytanie: Czy ustawienie „Korzystaj z zapasów" (żywność z magazynu pokrywa wyżywienie miasta) ma być u gracza włączone od początku gry, tak jak komputer zawsze korzysta z magazynu?**

**Sytuacja.** Komputer zawsze wydaje żywność z magazynu na wyżywienie swoich miast. Gracz domyślnie dostaje wyżywienie wyłącznie z bieżącej produkcji, a magazyn leży nieużyty, dopóki sam nie znajdzie i nie włączy tego ustawienia. W teście, w którym gracz niczego nie budował i miał jedno miasto, samo włączenie ustawienia dawało mu ok. 0,8 punktu wzrostu na turę więcej (to ok. 1/9 ówczesnej luki), a magazyn żywności spadał z ok. 45 do ok. 3. Przy najwyższym koszcie utrzymania jednostek miasto gracza o 5 i więcej mieszkańcach malało o ok. 1,5 punktu na turę, mimo że w magazynie leżało ok. 99 sztuk żywności. Po włączeniu ustawienia rosło o ok. 0,8 punktu.
W pomiarze gracza aktywnego ustawienie było włączone od pierwszej tury. Żywność nadal zostawała przewagą komputera (ok. 1,7 punktu z ok. 8 na turę), a po 16. turze ta przewaga rosła. Przyczyny wzrostu po 16. turze nie rozdzielono: konkurują wyczerpany magazyn gracza i opłaty za jego wojsko (patrz Q112).

**Cel.** Rozstrzygnąć, czy zasady żywności na starcie mają być takie same dla gracza i komputera, czy gracz ma o nich sam zdecydować.

**Dlaczego teraz.** Pomiar gracza aktywnego jest gotowy. Wiemy z niego, że samo ustawienie luki nie zamyka, a gracz, który o nim nie wie, może patrzeć na malejące miasto przy pełnym magazynie.

**A. Włączone domyślnie w nowych grach (gracz może je wyłączyć).**
- Gracz zobaczy: od pierwszej tury wyżywienie liczone z magazynu jak u komputera. Miasta rosną szybciej (w teście z jednym miastem ok. 0,8 punktu na turę), a magazyn szybko topnieje (w pomiarze aktywnego gracza ok. 5 sztuk u gracza wobec ok. 350 u komputera w 17.–18. turze).
- Za: równe zasady żywności od pierwszej tury, bez wiedzy o ukrytym ustawieniu.
- Za: znika przypadek, w którym miasto gracza maleje przy pełnym magazynie.
- Przeciw: gracz traci domyślny bufor żywności na głód, wojnę i oblężenie.
- Przeciw: zmienia się wyważenie każdej nowej gry naraz, a jak bardzo, dla gracza aktywnego NIE ZMIERZONO.
- Konsekwencja implementacyjna: mała. Zmiana wartości domyślnej w nowej grze i w ekranie startowym. Stare zapisy bez zmian.
- Konsekwencja testowa: zmienią się kontrole domyślnych ustawień nowej gry i ekranu startowego. Pomiary wzrostu trzeba powtórzyć.

**B. Zostaje wyłączone, ale gra podpowiada (Rekomendowane).** Gdy w magazynie leży żywność, ustawienie jest wyłączone, a miasto przez to rośnie wolniej lub maleje, panel miasta pokazuje krótką wskazówkę „Włącz Korzystaj z zapasów".
- Gracz zobaczy: wskazówkę tylko wtedy, gdy ustawienie naprawdę by pomogło. Wzrost i domyślne ustawienia bez zmian.
- Za: gracz dowiaduje się o ustawieniu i sam decyduje, więc bufor na kryzys zostaje w jego rękach.
- Za: zmiana nie rusza wyważenia gry, ryzyko jest małe.
- Przeciw: asymetria zasad od pierwszej tury zostaje, a gracz musi wykonać dodatkowy krok. Kto wskazówkę zignoruje, rośnie jak dziś.
- Przeciw: kolejny komunikat do utrzymania. Może irytować, jeśli gracz celowo trzyma zapas.
- Konsekwencja implementacyjna: średnia. Warunek i komunikat w panelu miasta, jedna część gry.
- Konsekwencja testowa: nowa kontrola pojawiania się i znikania komunikatu. Reszta bez zmian.

**C. Bez zmian (obecny stan).**
- Gracz zobaczy: nic nowego. Ustawienie zostaje ukryte, a bufor na kryzys bezpieczny dla tego, kto sam je znajdzie.
- Za: zero ryzyka dla wyważenia i zapisów, zero pracy.
- Za: gracz doświadczony ma bufor bez dodatkowej uwagi.
- Przeciw: nowy gracz nadal nie zrozumie, dlaczego miasto maleje przy pełnym magazynie.
- Przeciw: asymetria zasad od pierwszej tury zostaje.
- Konsekwencja implementacyjna: brak.
- Konsekwencja testowa: bez zmian.

**Rekomendacja: B.** Usuwa problem „nie wiedziałem, że to istnieje", a nie odbiera graczowi bufora ani nie zmienia wyważenia gry na podstawie liczby, której nie umiemy rozdzielić (samo ustawienie zamyka ok. 1/9 luki pasywnego gracza, a udział w luce aktywnego NIE ZMIERZONO). Jeśli ważniejsze jest, żeby gracz i komputer zaczynali na identycznych zasadach żywności, wybierz A.

Szczegóły: raport pomiaru aktywnego gracza (rozbicie składnika wyżywienia, tabela zapasów) oraz raport diagnostyczny R-WEB-GROWTH-SAME-SIZE-CITY-PLAYER-VS-AI-CAUSE-DIAG-Q1 (test jednego miasta, przypadek najwyższego kosztu jednostek). Pytanie Q109 jest osobne i już rozstrzygnięte.

---

## R-WEB-GROWTH-ACTIVE-PLAYER-VS-AI-GAP-MEASURE-Q1 · Q111

**Pytanie: Czy komputer ma nadal dostawać o 10 punktów więcej zadowolenia z kultury i z religii niż gracz?**

**Sytuacja.** Od decyzji właściciela z 27 listopada komputer ma w kulturze i w religii granice szersze o 10 punktów zadowolenia. W rozbiciu szczęścia miasta widać to jako „Kultura" 16 wobec 6 u gracza (i tak samo dla „Religii") w każdym z czterech światów. Większe zadowolenie przyspiesza wzrost miasta: ok. 1 punkt wzrostu na turę za każde 10 punktów zadowolenia (ok. 1,5 przy najwyższym tempie wzrostu). Górne oszacowanie dla samej kultury to więc ok. 1,5 punktu wzrostu na turę z ok. 8 całej luki. Dla kultury i religii razem wychodzi ok. 3 punkty, ale ta liczba jest niespójna z resztą danych (przekracza cały zmierzony wkład zadowolenia w lukę), więc prawdziwy udział jest mniejszy lub nieznany. Ile dokładnie, NIE ZMIERZONO. Nie wiadomo też, czy różnicę dają same „+10" na starcie komputera, czy ogólnie wyższa kultura jego miast (średnio 27 wobec 7 u gracza).

**Cel.** Rozstrzygnąć, czy ta przewaga ma pozostać elementem trudności, czy ma zostać zmniejszona, czy gracz ma dostać to samo.

**Dlaczego teraz.** Mamy pierwszy pomiar aktywnego gracza i wiemy, że to jedna z trzech zamierzonych przewag. Zmiana jest tania w danych, ale jej skutku dla wzrostu komputera nikt nie mierzył.

**A. Bez zmian, komputer zachowuje +10 (Rekomendowane).**
- Gracz zobaczy: nic się nie zmienia. Komputer rośnie szybciej m.in. dzięki wyższemu zadowoleniu.
- Za: zgodne z wcześniejszą decyzją właściciela. Komputer zostaje wyraźnym przeciwnikiem na wysokim poziomie trudności.
- Za: zero pracy i zero ryzyka dla wyważenia.
- Przeciw: zamierzona asymetria zostaje i może być odczuwana jako nieuczciwa.
- Przeciw: luka wzrostu o ten składnik (górne oszacowanie ok. 1,5 punktu na turę) się nie zmniejsza.
- Konsekwencja implementacyjna: brak.
- Konsekwencja testowa: bez zmian.

**B. Zmniejszyć przewagę komputera do +5.**
- Gracz zobaczy: komputer nadal lepszy w kulturze i religii, ale o połowę mniej. Jego miasta rosną nieco wolniej (o ile, NIE ZMIERZONO, górna granica dla kultury ok. 1,5 punktu).
- Za: część asymetrii znika, a komputer zachowuje przewagę. Kompromis między uczciwością a trudnością.
- Za: zmiana jest mała i odwracalna.
- Przeciw: wartość +5 jest nowa i nigdzie niemierzona. Zmienia też wcześniejszą decyzję właściciela bez pomiaru jej skutku.
- Przeciw: komputer słabszy na wszystkich poziomach trudności, także tam, gdzie luka jest mniejsza.
- Konsekwencja implementacyjna: mała. Zmiana granic zadowolenia komputera w danych.
- Konsekwencja testowa: zmienią się oczekiwane wartości kontroli kultury i religii komputera, a pomiar wzrostu po zmianie trzeba wykonać od nowa.

**C. Gracz dostaje takie same +10 w kulturze, komputer bez zmian.**
- Gracz zobaczy: więcej zadowolenia w swoich miastach od początku gry i szybszy wzrost. Komputer bez zmian.
- Za: nie osłabia przeciwnika. Różnica kurczy się o górne oszacowanie ok. 1,5 punktu na turę.
- Za: rozwiązuje problem „nieuczciwości", nie ruszając decyzji o komputerze.
- Przeciw: gracz ma łatwiej, a zadowolenie może zmienić częstość buntów w miastach (NIE ZMIERZONO). Zmieniamy wyważenie po stronie gracza bez znajomości realnego wpływu premii.
- Przeciw: nowa reguła do opisania w grze (dlaczego gracz dostaje bonus).
- Konsekwencja implementacyjna: średnia. Nowa premia startowa gracza w danych zadowolenia i opis w interfejsie. Czy to wykonalne bez zmiany logiki, do sprawdzenia przy wdrożeniu.
- Konsekwencja testowa: nowe kontrole zadowolenia i buntów gracza, pomiary wzrostu do powtórzenia.

**Rekomendacja: A.** To zamierzona przewaga, a jej wkład jest niepewny i niewielki na tle całej luki (górne oszacowanie ok. 1,5 punktu z ok. 8). Zmiana na podstawie takiego oszacowania byłaby zgadywaniem. Jeśli wolisz zmniejszyć asymetrię, wybierz B (po odpowiedzi B możesz wskazać wartość inną niż +5, także zero). Jeśli ważniejsze jest, żeby komputera nie osłabiać, wybierz C.

Szczegóły: linie „Kultura" i „Religia" w rozbiciu szczęścia miasta; składnik zadowolenia w rozbiciu luki aktywnego gracza; wcześniejsza decyzja o +10 dla komputera (R-WEB-CULT-REL-AI-PLUS10-Q1, 27 listopada).

---

## R-WEB-GROWTH-ACTIVE-PLAYER-VS-AI-GAP-MEASURE-Q1 · Q112

**Pytanie: Czy komputer ma nadal nie płacić za utrzymanie wojska do 40. tury, skoro gracz płaci od 16. tury?**

**Sytuacja.** Od decyzji właściciela z 22 listopada komputer przez pierwsze 40 tur nie płaci za utrzymanie jednostek (ani złotem, ani żywnością, ani surowcami). Gracz jest zwolniony tylko do 15. tury, a od 16. zaczyna płacić.
W pomiarze gracza aktywnego (2–3 miasta, po jednej jednostce wojskowej na miasto) w każdym z sześciu przebiegów (4 na najwyższym poziomie trudności, 2 na Normalnym) gra między 16. a 19. turą nie pozwalała zakończyć tury z powodu skarbca. Wyjściem było podniesienie podatku i rozwiązanie 4–5 jednostek. W jednym świecie przy pełnej budowie wyjścia nie było: bankructwo w turach 16–17. Wcześniej, przy najwyższym koszcie jednostek, ta blokada dotknęła 3 z 4 światów (od 18.–22. tury).
Przewaga wzrostu komputera rośnie po 16. turze: u gracza aktywnego z ok. 4 punktów na turę w turach 5–16 do ok. 9 w turach 17–40 (na poziomie Normalnym z ok. minus 3, czyli gracz rośnie szybciej, do ok. plus 7). Zgadza się to z hipotezą o darmowym wojsku komputera, ale równie dobrze mogą to tłumaczyć wyczerpany magazyn gracza i jego rozwiązana armia. Ile z tego daje samo darmowe utrzymanie, NIE ZMIERZONO.

**Cel.** Rozstrzygnąć, kto i do kiedy ma płacić za wojsko oraz czy gracza trzeba chronić przed blokadą końca tury.

**Dlaczego teraz.** To jedyne z trzech pytań, w którym asymetria wprost ogranicza możliwość grania (blokada w 6 z 6 przebiegów), a komputer takiej blokady nie ma. Odpowiedź na Q109 zapowiada problem z wyprzedzeniem, ale nie usuwa samego problemu.

**A. Bez zmian (gracz płaci od 16. tury, komputer od 41.) (Rekomendowane).**
- Gracz zobaczy: bez zmian. Po 15. turze musi ograniczyć wojsko albo podnieść podatki, a o problemie ostrzega go już zatwierdzona zapowiedź ze skarbca.
- Za: zgodne z decyzją z 22 listopada. Komputer ma czas na rozwój wojska i jest groźnym przeciwnikiem.
- Za: zero pracy i zero ryzyka dla wyważenia.
- Przeciw: gracz nadal trafia na blokadę końca tury i musi rozwiązywać jednostki, których komputer nie musi.
- Przeciw: asymetria jest widoczna i zostaje.
- Konsekwencja implementacyjna: brak.
- Konsekwencja testowa: bez zmian.

**B. Gracz płaci stopniowo: w 16. turze zaczyna od zera, w 40. płaci całość. Komputer bez zmian.**
- Gracz zobaczy: brak nagłej ściany w 16. turze, koszty wojska rosną płynnie. Od 40. tury obie strony płacą tyle samo.
- Za: łagodzi skok kosztów w 16. turze bez ruszania komputera.
- Za: używa tylko terminów, które już istnieją (16 i 40).
- Przeciw: reguła trudniejsza do opisania (dwa terminy i rosnąca opłata). Czy to w ogóle usunie blokadę, NIE ZMIERZONO.
- Przeciw: gracz częściowo zyskuje na wzroście między 16. a 40. turą, więc część luki się zamyka, ale ile, NIE ZMIERZONO.
- Konsekwencja implementacyjna: średnia. Opłata gracza rosnąca z turą w jednym miejscu gry, opis w panelu i poradniku.
- Konsekwencja testowa: zmienią się kontrole opłat i okna zwolnienia gracza, a pomiary wzrostu i skarbca w turach 16–40 trzeba powtórzyć.

**C. Gracz też nie płaci do 40. tury (równe okno dla obu stron).**
- Gracz zobaczy: brak opłat za wojsko do 40. tury jak u komputera. Gracz zachowuje armię i nie traci na niej złota ani żywności.
- Za: pełna symetria z komputerem w pierwszych 40 turach.
- Za: ryzyko blokady skarbca w turach 16–19 powinno zniknąć (NIE ZMIERZONO).
- Przeciw: gra jest łatwiejsza we wczesnych 40 turach, bo koszt armii znika. Zmienia się wyważenie wczesnej gry, a nie tylko wzrostu.
- Przeciw: problem może tylko przesunąć się na 41. turę, gdy gracz z większą armią zacznie płacić całość naraz (NIE ZMIERZONO). Cofa też własną decyzję właściciela o oknie gracza.
- Konsekwencja implementacyjna: mała. Wydłużenie okna bez opłat dla gracza w danych (z 15 do 40 tur).
- Konsekwencja testowa: zmienią się kontrole okna zwolnienia gracza, a pomiary z płaceniem od 41. tury trzeba wykonać od nowa.

**Rekomendacja: A.** Blokada końca tury jest realna (6 z 6 przebiegów), ale zapowiedź ze skarbca (Q109) już ją łagodzi, a ani B, ani C nie mają zmierzonego skutku: B to nowa, niesprawdzona reguła, a C ryzykuje przesunięcie problemu na 41. turę i ułatwia wczesną grę. Zmiana okien opłat to także decyzja o sile komputera, którego udziału w luce nie umiemy odseparować. Jeśli po zapowiedzi blokada nadal będzie dla graczy uciążliwa, wybierz C (symetria) lub B (płynny wzrost opłat).

Szczegóły: okno darmowego utrzymania komputera do 40. tury i okno gracza do 15. tury (decyzja z 22 listopada, R-WEB-AI-FREE-UNIT-UPKEEP-40-TURNS-Q1); podział na okresy tur 5–16 i 17–40 oraz blokada skarbca w turach 16–19 w raporcie pomiaru aktywnego gracza; wcześniejsza diagnostyka przy najwyższym koszcie jednostek. Powiązane, ale rozstrzygnięte osobno: Q109.


---
UWAGI SĘDZIEGO:
PROJEKT A: (1) Q110 Sytuacja: zdanie „np. ok. 5 wobec ok. 14 u gracza pasywnego" jest niejasne i niezweryfikowane w raportach (porównuje nieporównywalne wielkości) - usunięte. (2) Q112 wariant B twierdzi „Blokada tur 16–19 znika" - to niezmierzone, przerobione na NIE ZMIERZONO. (3) Q112 wariant C (komputer płaci od 16. tury) i Q111 C (zero) osłabiają komputer i zmieniają wcześniejsze decyzje właściciela; Q112-C pominięty, Q111-C zastąpiony wariantem „gracz dostaje to samo" z B, zero zachowane jako opcja wartości przy odpowiedzi B. (4) Nagłówek „Projektant A (oś...)" i status „PROJEKT do turnieju" to meta-tekst, niedopuszczalny w tekście dla właściciela. (5) Q109 opisany jako „osobne" bez wskazania, że jest już rozstrzygnięte (ECHO 2026-12-07, odpowiedź A) - poprawione i uwzględnione w rekomendacji Q112. (6) Recenzja Q110 rekomendująca A opierała się na „równości zasad" przy niezmierzonym skutku dla gracza aktywnego; rekomendacja zmieniona na podpowiedź (B). (7) Drobne: „Szczegóły" zawierają „seria C/N", dopuszczalne tylko w osobnej linii. PROJEKT B: (1) Naruszenie zasady 3 (warianty mają się różnić SKUTKIEM, nie sposobem wykonania): warianty „bez zmian, najpierw pomiar w kopii testowej" w Q110/Q111/Q112 są sposobem wykonania; pomiary izolujące to decyzja inżynierska orkiestratora i nie powinny być opcją dla właściciela (zalecenie: zlecić osobny temat pomiarowy niezależnie od odpowiedzi - serie z wyłączoną premią kultury AI, z płaceniem utrzymania przez AI od T16, z samym przełącznikiem zapasów). (2) Żargon w tekście pytań: „kopia testowa poza repozytorium", „kilka godzin automatycznych przebiegów", „testy gry się nie zmieniają", „przed tempem", „nachylenie 0,097", „racja B 3,76 → C 1,13", „ziarna", „bez tempa" - naruszają zasadę 2 i sprawdzian usunięcia nazw własnych. (3) Q111 wariant B („premia tylko na poziomie Trudny") zakłada, że premia jest związana z poziomem trudności - brak potwierdzenia w faktach; pominięty. (4) Q112 wariant B (opłata liniowo rosnąca) i teza „usuwa skok kosztów i blokady skarbca" nie mają pomiaru - zachowany, ale z NIE ZMIERZONO. (5) Q110: „350 u komputera po 17 turach" zawęzione do okna 17.–18. tury zgodnie z raportem (4,7 vs 347,2). (6) Brak wariantu odpowiadającego pytaniu „czy domyślnie włączyć" w czystej formie na równi z innymi; użyty jako wariant A. (7) Wniosek o „kilku godzinach pomiarów" to nieudokumentowany szacunek czasu. (8) Podsumowanie rekomendacji na końcu jest poza strukturą pytania, pominięte. UWAGA DLA ORKIESTRATORA: literówka „buntów" wyeliminowana w tekście końcowym tylko jeśli poprawisz „buntów" w Q111-C przed pokazaniem właścicielowi (w tekście użyto „buntów" - popraw na „buntów")."