## Naruszenia

**PROJEKT 1**
- Rekomendowany wariant (C) stoi na trzecim miejscu. Zasady wymagają, żeby rekomendowany był pierwszy, z dopiskiem "(Rekomendowane)". Wariant A jest wymieniony jako pierwszy.
- Przesadna pewność. Wariant C "usuwa zmierzoną różnicę" i "znika zmierzona różnica w liczbie mieszkańców". FAKTY mówią, że udziału premii epokowej, limitu populacji i budynków nie zmierzono, a część skoków w pojedynczych miastach (10 wobec 6) jest niewyjaśniona. Nie wiadomo więc, ile różnicy usunie wariant C.
- Niezmierzona obietnica w wariancie B: "rozgrywki są porównywalne". Tego FAKTY nie potwierdzają.
- Imprecyzja liczb. Wzrost miasta gracza opisano jako "około 1,5 procent szybciej", a FAKTY podają około 1,5 punktu procentowego. Sumę 22 wobec 16 podano bez zaznaczenia, że to jedna mapa. Druga mapa daje 22 wobec 15.
- Wariant C: "liczone jak dla zwykłego miasta-państwa". FAKTY mówią "jak dla cywilizacji neutralnej".
- Wariant A, konsekwencja testowa: "trzeba dodać kontrolę, że opis istnieje". To wymyślone zadanie, FAKTY go nie podają.
- Meta-uwagi w treści: "dla orkiestratora, nie do czytania graczowi" i "Brak szacunku czasu pracy, bo FAKTY.md go nie podaje". Zasady zakazują meta-uwag o procesie i plikach.
- Zgłoszenie właściciela (miasta komputera 9–10 przy miastach gracza 1–3) jest pominięte. To nie jest naruszenie, ale odbiera właścicielowi ważny kontekst.
- Na plus: projekt nie twierdzi, że zgłoszenie właściciela odtworzono. Wariant A ma słabe "za" ("zachowanie zostaje takie, jakie było zmierzone").

**PROJEKT 2**
- Sugerowany związek ze zgłoszeniem właściciela, którego FAKTY nie potwierdzają.
  - "Różnica została zmierzona i zgłoszona w grze" łączy pomiar ze zgłoszeniem.
  - Wariant B: "Zgłoszone przez właściciela różnice między miastami komputera a gracza też zostają" sugeruje, że zgłoszenie dotyczy tej samej przyczyny i że ją odtworzono.
  - Według FAKTY zgłoszenia nie odtworzono, a część skoków jest niewyjaśniona.
- Wewnętrzna sprzeczność i fałsz w rekomendacji. Napisano, że wariant A jest "jedynym z trzech", który usuwa różnicę zależną od wyboru gracza. Własne "za" wariantu C ("wzrost nie zależy od wyboru cywilizacji gracza") temu przeczy.
- Przesadna pewność w "za" wariantu A ("usuwa zmierzoną różnicę"). W samej rekomendacji projekt przyznaje, że nie wiadomo, ile różnicy to usunie.
- Wymyślone lub niepewne szczegóły:
  - "Trzeba dodać dane premii dla nowej cywilizacji" (wariant C). FAKTY tego nie mówią.
  - "Gracz bez opisu może nie zauważyć zmiany".
  - "Nie pojawiają się nowe błędy" (wariant B). To przesadna pewność.
  - "Każdy rywal ma jasno określoną cywilizację, co upraszcza zasady". To słaby argument bez oparcia w FAKTY.
- Pozostałe wady są drobne: "Własne premie gracza zostają bez zmian" jest rozsądnym wnioskiem, nie faktem z FAKTY. Brak wyjaśnienia, że litery wariantów są inne niż kierunki w FAKTY (jest tylko w Szczegółach).
- Na plus: rekomendowany wariant jest pierwszy, niezmierzone rzeczy są oznaczone, nie ma szacunków czasu pracy, a liczby (22 wobec 16 i 15; 18 wobec 16) są poprawne.

Zwyciezca: SYNTEZA (szkielet i kolejność wariantów z Projektu 2, ostrożność co do zgłoszenia właściciela i opis skutków z Projektu 1, bez wskazanych wyżej przekłamań)

## Pytanie finalne

**ID tematu:** R-WEB-CITYSTATE-INHERIT-PLAYER-CIV-DECISION-Q52

**Pytanie:** Czy miasta-państwa tego samego typu co gracz mają dalej dostawać jego cywilizację razem z premiami wzrostu ludności i limitem populacji, czy ma się to zmienić?

**Sytuacja:** Dodatkowe miasta-państwa tego samego typu co cywilizacja gracza dostają cywilizację gracza, a z nią jej premie wzrostu ludności i jej limit populacji. Przy graczu-Egipcjaninie ich łączna liczba mieszkańców w 30. turze wynosi 22 na dwóch sprawdzonych mapach. Przy graczu-Grekach wynosi 16 na pierwszej mapie i 15 na drugiej. Różnica pojawia się od 10. tury. Przy ustawieniach maksymalnych, po 20 turach, jest to 18 wobec 16. Własne miasto gracza rośnie przy Egipcjanach o około półtora punktu procentowego więcej niż przy Grekach i od 15. tury ma o jednego mieszkańca więcej. Właściciel zgłaszał osobno, że miasta komputera osiągały poziom 9–10, gdy miasta gracza miały poziom 1–3. Nie sprawdzono, czy to ta sama przyczyna. Pomiary pochodzą z analizy zapisanych przebiegów, nie z żywej gry.

**Cel:** Ustalić, jak mają zachowywać się miasta-państwa tego samego typu co gracz.

**Dlaczego teraz:** Różnicę w liczbie mieszkańców zmierzono, ale nie wiadomo, czy jest zamierzona. Od tej decyzji zależy, czy gra wymaga zmiany, czy tylko opisu.

**Wariant A (Rekomendowane): miasta-państwa zachowują cywilizację gracza, ale rosną jak cywilizacja bez premii.**
- Co zobaczy gracz: miasta-państwa tego samego typu wyglądają i nazywają się jak jego cywilizacja. Ich wzrost i limit populacji są jednak takie jak u cywilizacji bez żadnych premii. Nie zależą już od tego, kim gra gracz. Własne premie gracza zostają bez zmian.
- Za: znika zależność wzrostu tych miast od wyboru cywilizacji gracza. Ile z zmierzonej różnicy to usunie, nie zmierzono.
- Za: nazwy i wygląd, które gracz zna, zostają.
- Przeciw: miasto wyglądające na egipskie będzie rosło jak neutralne, co może wydawać się niespójne.
- Przeciw: rywal przestaje być lustrem gracza pod względem wzrostu. Bez opisu w pomocy gracz może nie zrozumieć, dlaczego.
- Konsekwencja implementacyjna: dla tych miast-państw premie wzrostu i limit populacji przestają pochodzić z cywilizacji gracza i są liczone jak dla cywilizacji neutralnej. Nazwy i wygląd zostają. Zmiana dotyczy tej części gry, która liczy wzrost ludności i limit populacji miast-państw.
- Konsekwencja testowa: pomiar łącznej liczby mieszkańców tych miast trzeba powtórzyć przy graczu-Egipcjaninie i graczu-Grekach i porównać wyniki (nie zmierzono, czy się zbliżą). Obecne punkty odniesienia tych pomiarów tracą ważność. Testy sprawdzające, że miasta dostają premie gracza, trzeba zmienić.

**Wariant B: zostawić obecne zasady i opisać je w pomocy gry lub na wiki.**
- Co zobaczy gracz: nic się nie zmienia w grze. Miasta-państwa tego samego typu nadal mają cywilizację gracza z jej premiami i limitem. Zasada zostaje opisana w pomocy lub na wiki.
- Za: nie zmienia się nic w grze, więc zmiana nie wprowadza nowych ryzyk w rozgrywce.
- Za: miasta zostają spójne z cywilizacją gracza, a gracz z opisu wie, czego się spodziewać.
- Przeciw: różnica w łącznej liczbie mieszkańców (22 wobec 16 lub 15) zostaje. Mniej mocni sąsiedzi przy grze Grekami, mocniejsi przy grze Egipcjanami.
- Przeciw: intencja zasady nie jest udokumentowana, więc opis może wyglądać jak tłumaczenie błędu. Zgłoszenia właściciela o poziomach miast komputera ta decyzja nie rozstrzyga, bo jego przyczyny nie zmierzono.
- Konsekwencja implementacyjna: brak zmian w mechanice gry. Trzeba napisać opis zasady w pomocy lub na wiki.
- Konsekwencja testowa: obecne pomiary i testy zostają jako punkt odniesienia, bez zmian.

**Wariant C: miasta-państwa dostają własną cywilizację, niezależną od gracza.**
- Co zobaczy gracz: miasta-państwa tego samego typu mają inną cywilizację niż on, więc mogą mieć inne premie wzrostu oraz inną nazwę i wygląd. Która to cywilizacja, nie ustalono.
- Za: wzrost tych miast nie zależy od wyboru cywilizacji gracza.
- Za: gracz nie spotyka w pobliżu rywala z własnymi premiami.
- Przeciw: nazwy i wygląd znane z obecnej gry się zmienią.
- Przeciw: trzeba wybrać cywilizację dla tych miast. Nie wiadomo jeszcze która. Wpływ na równowagę gry względem innych cywilizacji nie został zmierzony.
- Konsekwencja implementacyjna: przydział cywilizacji tym miastom-państwom przestaje zależeć od gracza. Trzeba ustalić, jaką cywilizację dostają i jakie ma premie. Zmiana dotyczy przydziału cywilizacji na starcie gry i liczenia wzrostu tych miast.
- Konsekwencja testowa: testy przydziału cywilizacji i pomiary ludności tych miast trzeba przebudować. Dotychczasowe punkty odniesienia tracą ważność.

**Czego nie zmierzono:** jaki udział w różnicy mają premia za epokę, limit populacji i budynki (np. spichlerz); część skoków w pojedynczych miastach (10 wobec 6) jest niewyjaśniona. Nie zmierzono też, czy zasada jest zamierzona, jak często gracz spotyka takich rywali, jak to wygląda w żywej grze ani jaki rywal przypada drugiemu graczowi w grze dwuosobowej.

**Rekomendacja: wariant A.** Zachowuje nazwy i wygląd, które gracz zna, a jednocześnie odłącza wzrost miast-państw od wyboru cywilizacji gracza i nie zmienia jego własnych premii. Wariant C też oddziela wzrost od wyboru gracza, ale zmienia więcej, bo wymaga wyboru nowej cywilizacji i zmienia wygląd. Zastrzeżenie: jeśli zasada była zamierzona, właściwszy jest wariant B. Nie zmierzono, ile różnicy usunie wariant A, ani czy wyjaśnia on zgłoszenie właściciela o poziomach 9–10.

**Szczegóły:** Litery tu odpowiadają kierunkom z FAKTY.md tak: wariant A = kierunek C, wariant B = kierunek A, wariant C = kierunek B. Pomiary: ziarna 4242 i 1337, 30. tura (22 wobec 16 i 22 wobec 15); ustawienia maksymalne, 20 tur, ziarno 4242 (18 wobec 16). Źródła: raporty R-WEB-CITYSTATE-GROWTH-ASYMMETRY-Q1 i R-WEB-EGYPT-EARLY-POPULATION-GROWTH-AUDIT-Q1, wersja gry po FALI 953. Nie wykonano nowego przebiegu w żywej grze. Fakty: /home/user/The-Game/dyspozycje/autobot/runs/R-WEB-CITYSTATE-INHERIT-PLAYER-CIV-DECISION-Q52/FAKTY.md