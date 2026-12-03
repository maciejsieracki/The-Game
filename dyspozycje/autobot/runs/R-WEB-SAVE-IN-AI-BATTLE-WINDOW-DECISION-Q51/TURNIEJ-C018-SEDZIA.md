## Naruszenia

**PROJEKT 1**
- Zasada 1: tekst pytania ("Dlaczego teraz") zawiera "po fali 953". "Fala" jest na liście zakazanych słów. Numer fali powinien trafić tylko do linii "Szczegóły".
- Zasada 1: "Dlaczego teraz" zawiera też meta-uwagę o procesie ("decyzja określa, co naprawiać przed kolejnym wdrożeniem").
- Zgodność z FAKTY: "pojawia się u każdego gracza, który ma włączone ręczne bitwy i zapisuje w tym oknie" to przesadna pewność. FAKTY podają pomiar na 3 ziarnach map, nie na każdym graczu. To samo dotyczy wariantu C ("będzie wpływał na każdego gracza").
- Zgodność z FAKTY: wariant A twierdzi "nie ma ryzyka, że po wczytaniu gracz zobaczy okno w innym stanie". Tego nie zmierzono, to wniosek. Wariant A twierdzi też, że "nie zmienia formatu zapisu" i "nie wymaga przenoszenia dodatkowych danych". FAKTY tego nie podają.
- Zgodność z FAKTY: wariant A zawiera zdanie "zapis z menu także jest niemożliwy do rozstrzygnięcia bitwy". Jest ono niegramatyczne i niezrozumiałe.
- Zgodność z FAKTY: minus A, że zapis z menu "może wyglądać jak usterka", jest spekulacją spoza FAKTY.
- Zasada 2: dwa "Za" w wariancie C ("nie trzeba nic zmieniać ani testować" oraz "gracz nadal może zapisać grę") są słabe i wzajemnie powtarzalne. Wymóg dwóch zalet jest formalnie spełniony, ale wartość merytoryczna jest niska.
- Zasada 1: nazwa wariantu B i opisy używają żargonu "stan wznowienia", który nie przechodzi sprawdzianu czytania na głos.
- Pozytyw: projekt oznacza "Czego nie zmierzono", ma poprawną kolejność wariantów i nie szacuje czasu pracy.

**PROJEKT 2**
- Zgodność z FAKTY: rekomendacja B opiera się na tezie "zapis w oknie ataku jest naturalnym oczekiwaniem gracza". FAKTY mówią, że odbiór przez gracza nie został zmierzony, więc to wymyślone twierdzenie.
- Zgodność z FAKTY: przesadna pewność w korzyściach B. Projekt pisze "gracz nic nie traci i może wrócić dokładnie do tej samej sytuacji" oraz "po wczytaniu gra zachowuje się tak samo jak gra bez zapisu". Nic nie zmierzono dla B, bo to dopiero kierunek.
- Zgodność z FAKTY: przesadna pewność w korzyści A, "zapobiega problemowi w całości".
- Zgodność z FAKTY: minusy B zawierają twierdzenia spoza FAKTY: "to największa zmiana", "zmiana formatu zapisu może wprowadzić nowe błędy", "zapisy zrobione przed poprawką mogą nie dać się naprawić". Ostatnie jest oznaczone "nie zmierzono", ale i tak jest dodanym faktem.
- Zgodność z FAKTY: minusy A zawierają wymyślone twierdzenia. Chodzi o "w najważniejszym momencie tury" i "w długiej bitwie gracz może nie mieć żadnego zapisu przez dłuższy czas". FAKTY nie mówią nic o długości bitwy ani o wadze momentu.
- Zasada 2: dwa "Za" w C są słabe. "Zachowanie gracza po zapisie nie zmienia się" to wypełniacz.
- Zasada 2: sekcja "Czego nie zmierzono" jest tylko w "Szczegóły". W treści pytania brakuje wyraźnego zastrzeżenia, że B jest rekomendowane mimo niezmierzonego kosztu.
- Pozytyw: brak słowa "fala" w treści, język jest bardziej ludzki, poprawnie zaznaczono, że problem dotyczy tylko ręcznego wyboru bitew, i nie szacuje czasu pracy.

Zwyciezca: SYNTEZA

## Pytanie finalne

**Temat:** R-WEB-SAVE-IN-AI-BATTLE-WINDOW-DECISION-Q51

**Sytuacja:** Dotyczy tylko gracza, który włączył ręczny wybór bitew. Przy ustawieniu domyślnym, gdy bitwy rozstrzygają się automatycznie, takiego okna nie ma i problem nie występuje. Gdy komputer atakuje gracza, pojawia się okno przed bitwą z przyciskami: wycofaj, auto, bitwa, zapisz. Przycisk „Zapisz" działa i zapis przechodzi bez błędu. Po wczytaniu takiego zapisu przepada jednak reszta tury komputera i nierozstrzygnięta bitwa.

W grze kontrolnej, bez zapisu, komputer po oknie wykonuje jeszcze 3 ruchy i zyskuje 9 do skarbu. Po wczytaniu zapisu nie wykonuje żadnego ruchu i skarb się nie zmienia. W następnej turze komputer atakuje ponownie i pojawia się drugie takie okno. Po 6 turach stan gry różni się od gry bez zapisu. Mierzono to na 3 mapach i problem wystąpił na każdej. Zwykły zapis i wczytanie poza oknem ataku dały zgodny przebieg we wszystkich 42 sprawdzonych przypadkach (3 mapy, zapis w turach 5 i 10).

**Cel:** Wybrać zachowanie zapisu w oknie ataku komputera, w którym gracz nie traci po cichu części tury komputera.

**Dlaczego teraz:** Problem występuje w obecnej wersji gry u każdego, kto zapisze w tym oknie przy ręcznym wyborze bitew. Bez decyzji nie wiadomo, czy poprawiać sam zapis, czy ograniczyć go w tym oknie.

**Wariant A (Rekomendowane): zablokować zapis w oknie ataku komputera**
- Co zobaczy gracz: przycisk „Zapisz" w oknie znika albo jest wyszarzony z krótkim wyjaśnieniem. Zapis z menu jest niemożliwy do czasu rozstrzygnięcia bitwy. Po bitwie zapis znów działa.
- Za: gracz nie zapisze stanu, po którego wczytaniu przepada część tury komputera.
- Za: zmiana jest ograniczona do jednego okna i jednego warunku blokady, a jej skutek da się opisać w całości.
- Przeciw: gracz nie może zapisać gry w trakcie ataku komputera, także z menu.
- Przeciw: blokada z menu jest szersza niż samo zmierzone zachowanie, bo zapisu z menu w tym oknie nie mierzono.
- Konsekwencja implementacyjna: ukryć albo wyszarzyć przycisk w oknie ataku komputera i objąć blokadą zapisu także moment nierozstrzygniętego ataku komputera, również przy zapisie z menu. Zmiany dotyczą okna przed bitwą i reguł blokady zapisu.
- Konsekwencja testowa: dodać sprawdzenie, że w oknie ataku zapis jest niedostępny, a po bitwie działa, oraz że blokada obejmuje zapis z menu. Dotychczasowe sprawdzenia zwykłego zapisu i wczytania (42 z 42) muszą nadal przechodzić.

**Wariant B: zapisywać stan i odtwarzać okno po wczytaniu**
- Co zobaczy gracz: zapis w oknie ataku jest dozwolony. Po wczytaniu gracz widzi to samo okno przed bitwą, a tura komputera dokańcza się normalnie.
- Za: gracz może zapisać grę w każdej chwili, także w trakcie ataku komputera.
- Za: celem jest przebieg taki sam jak w grze bez zapisu, czyli 3 ruchy i +9 do skarbu po oknie.
- Przeciw: do zapisu trzeba dodać informację, na czym stanęła tura komputera i nierozstrzygnięta bitwa. Jej zawartości nie zmierzono.
- Przeciw: nie sprawdzono, czy odtworzone okno i dalsza tura będą zgodne z oryginałem w innych sytuacjach, np. przy ataku na jednostkę w polu, ataku barbarzyńców czy przy zdrowiu jednostek.
- Konsekwencja implementacyjna: rozszerzyć zapis o informację o przerwanej turze komputera i bitwie, a przy wczytaniu odtworzyć okno i dokończyć turę. Zmiany obejmują zapis, wczytywanie i przebieg tury komputera.
- Konsekwencja testowa: nowe sprawdzenia, że zapis w oknie ataku i wczytanie dają ten sam przebieg co gra bez zapisu po 6 turach, na kilku mapach. Rozszerzyć też sprawdzenia zapisu o nowe dane. Dotychczasowe sprawdzenia zwykłego zapisu muszą nadal przechodzić.

**Wariant C: zostawić jak jest**
- Co zobaczy gracz: zapis w oknie przechodzi, a po wczytaniu przepada reszta tury komputera i nierozstrzygnięta bitwa, bez żadnego ostrzeżenia.
- Za: nie wymaga zmian w grze ani w zapisie.
- Za: nie zmienia obecnego sposobu zapisywania w innych sytuacjach.
- Przeciw: gracz po wczytaniu traci ruchy komputera i złoto w jego skarbie, a przebieg gry po kilku turach różni się od gry bez zapisu.
- Przeciw: problem pojawił się na wszystkich 3 sprawdzonych mapach, więc może wracać przy każdym ataku komputera w trybie ręcznych bitew.
- Konsekwencja implementacyjna: brak zmian w kodzie.
- Konsekwencja testowa: brak nowych sprawdzeń. Zmierzony problem zostaje, a nic go nie wykrywa.

**Czego nie zmierzono:** zdrowie jednostek, zawartość tego, co trzeba by zapamiętać o przerwanej turze komputera, zapis z menu w oknie ataku, atak na jednostkę w polu, atak barbarzyńców, odbiór problemu przez graczy.

**Rekomendacja:** Wariant A (Rekomendowane). Jako jedyny usuwa zmierzoną cichą utratę części tury komputera, a jego skutek da się opisać w całości na podstawie pomiarów. Wariant B daje graczowi najwięcej swobody, ale jego koszt i zgodność przebiegu w innych sytuacjach nie zostały zmierzone. Wariant C zostawia problem bez zmian i bez ostrzeżenia. Ceną A jest brak możliwości zapisu w trakcie ataku komputera. Jeśli ta swoboda jest dla gracza ważniejsza, wariant B jest uzasadnionym wyborem, ale wymaga dalszych pomiarów.

Szczegóły: R-WEB-SAVESTATEFIX-LIVE-MEASURE-Q1 (runda 3, pomiar w żywej grze po fali 953, 3 ziarna map). Źródło faktów: dyspozycje/autobot/runs/R-WEB-SAVE-IN-AI-BATTLE-WINDOW-DECISION-Q51/FAKTY.md. Przyczyna w kodzie wg pomiaru: stan wznowienia tury komputera nie trafia do zapisu, blokada zapisu w trakcie bitwy nie obejmuje okna ataku komputera, a przy wczytaniu flagi są zerowane.