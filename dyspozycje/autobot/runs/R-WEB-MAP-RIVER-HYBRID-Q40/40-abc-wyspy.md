# Q40 — jakie rzeki mają mieć najmniejsze wyspy?

**Sytuacja**

W izolowanej wersji roboczej generatora map łączymy zatwierdzone rozwiązania 2 i 3. Każda rzeka główna ma mieć co najmniej cztery średnie odnogi, a każda średnia odnoga co najmniej cztery dopływy. Hybryda ma też dać gęstsze ujścia i lepsze pokrycie mapy przez rzeki. Na Kontynentach 84 × 60 (ziarno 42) cztery z ośmiu wysp objętych testem miały 47, 17, 11 i 11 heksów, a największe przerwy między ujściami wyniosły odpowiednio 40, 17, 11 i 11 przy limicie 7.

**Cel pytania**

Jak potraktować najmniejsze wyspy, dla których obowiązek ujść i pełne drzewo rzeczne są dziś sprzeczne?

**Dlaczego teraz**

Bramka sprawdza każdą końcową masę lądową od 8 heksów, a samo drzewo wymaga co najmniej 57 różnych heksów (1 + 4 × 6 + 16 × 2), przed doliczeniem minimalnej długości koryta głównego i odstępów. Obecny generator pomija masy poniżej 60 heksów. Więcej prób nie zmieści drzewa na wskazanych wyspach. Na mapach 168 × 120 bramka ujść też pozostaje czerwona (Kontynenty, ziarno 42, 20 mas ponad limitem, najgorsza przerwa 112. Pangea, ziarno 7, jedna masa ponad limitem, przerwa 28).

### A — Dostosować wyspy do pełnych drzew

Powiększyć lub połączyć wyspy o niewystarczającej pojemności. Na każdej końcowej masie od 8 heksów obowiązuje limit przerwy 7 i pełna hierarchia.

- **Za.** Wyspy objęte bramką mają ten sam standard rzek. Obecny zakres i limit testu ujść pozostają w mocy.
- **Przeciw.** Część wysp może zniknąć jako odrębne masy. Zmienione wybrzeża mogą wpłynąć na miejsca startowe i rozmieszczenie zasobów. Nawet większa, wąska wyspa może mieć za mało miejsca na odnogi.
- **Implementacja.** Dostosować geografię przed generowaniem rzek, uwzględniając kształt i miejsce na odnogi. Sprawdzić wynik na końcowych masach po wszystkich etapach.
- **Testy.** Odtworzyć przypadki 47/17/11/11 oraz większą wąską wyspę. Porównać liczbę wysp, wybrzeża, miejsca startowe i zasoby. Sprawdzić niezmienioną bramkę ujść, hierarchię i pokrycie.

### B — Zachować pełne drzewa, ograniczyć obowiązek ujść

Podnieść próg powierzchni testu ujść z 8 heksów do jawnej, uzasadnionej wartości. Od nowego progu nadal obowiązuje limit przerwy 7. Poniżej progu wyspy mogą pozostać bez rzek i ujść.

- **Za.** Wszystkie rzeki zachowują jeden model hierarchii. Wyspy i wybrzeża zachowują swoją geografię.
- **Przeciw.** Część małych wysp może zostać bez rzek. Bramką objętych będzie mniej wysp. Próg powierzchni nadal zostawia trudne kształty w obowiązkowym zakresie.
- **Implementacja.** Wyprowadzić próg z wymaganych długości, odstępów i geometrii generatora oraz jawnie uzgodnić konkretną wartość. Spiąć zakres generatora i testu. Raportować pominięte masy i wyniki według dotychczasowego zakresu porównawczego.
- **Testy.** Sprawdzić próg −1, próg i próg +1 oraz wąską wyspę powyżej progu. Potwierdzić, że przerwa 8 nadal powoduje błąd na wyspie objętej bramką.

### C — Krótkie samodzielne cieki na małych wyspach

Zachować limit przerwy 7 na końcowych masach od 8 heksów. Na masach 8–56 heksów dopuścić krótkie samodzielne cieki z ujściami jako jawny wyjątek od hierarchii. Przypadki 57–59 heksów wymagają weryfikacji z uwagi na obecny próg generatora wynoszący 60. Każde poszerzenie wyjątku wymaga dodatkowego uzasadnienia geometrią i jawnej decyzji.

- **Za.** Rzeki i ujścia nadal obejmują małe wyspy, a zakres bramki sięga wszystkich dotychczas badanych mas. Geografia wysp pozostaje taka sama, a większe systemy rzeczne zachowują pełną hierarchię.
- **Przeciw.** Generator i mechaniki korzystające z danych o rzekach muszą obsłużyć dwa typy sieci. Na najciaśniejszych wyspach trzeba jeszcze wykazać, że da się rozmieścić wystarczająco dużo ujść bez kolizji.
- **Implementacja.** Adaptować istniejące uzupełnianie ujść, znacznik wyjątku sprawdzać według końcowej masy lądowej i zachować prawidłowe cieki w filtrze końcowym. Liczyć hierarchię tylko dla drzew. Na większych masach zagęszczać ujścia pełnymi drzewami i traktować nieudaną próbę wygenerowania drzewa jako problem do poprawy.
- **Testy.** Odtworzyć przypadki 47/17/11/11 z przerwami najwyżej 7 oraz granice 7/8 i 56/57/59/60. Sprawdzić deterministyczność, ciągłość cieku i prawidłowe ujście. Negatywne mutacje mają wykazać błąd po dopuszczeniu samotnego cieku na większej masie oraz po usunięciu wymaganej odnogi lub dopływu. Liczyć dzieci dla każdego rodzica osobno.

**Rekomendacja — C.** Zachowuje ujścia na całym dotychczasowym zakresie i pełne drzewa na większych masach, z wyjątkiem ograniczonym do udokumentowanej pojemności.

**Wg profilu: typowana C, bo §3.2 wskazuje na pełny zakres funkcji tam, gdzie dodatkowa część ma samodzielny sens dla gracza.** Samodzielne cieki zapewniają rzeki na małych wyspach w ich obecnej geografii, przy zachowaniu pełnych drzew na większych masach. Właściciel wybiera A, B lub C.

**Wspólna akceptacja**

Sprawdzić łącznie hierarchię, pokrycie, odstępy ujść i długie odcinki wodne. Powtórzyć próby na Kontynentach i Pangei, na mapach 84 × 60 i 168 × 120, dla różnych ziaren i poziomów gęstości. Dołączyć oględziny wybrzeży i powtarzane, wyłączne pomiary czasu w porównywalnych warunkach. Decyzja pozwala kontynuować izolowaną pracę, a integracja wymaga niezależnego Evaluatora, Final Control i zweryfikowanego zapisu ROBOCZEJ.

## Ocena sędziego

- **Warstwa 1 — profil.** Proponent 2 wygrywa, bo wprost stosuje §3.2 do zakresu funkcji widocznej dla gracza. Proponent 1 rozpoznaje ten sam motyw łączenia wartościowych części i trafnie przywołuje wcześniejsze 2+3, lecz ogólniej opisuje wzorzec z profilu. Wariant A również zachowuje zakres bramki ujść. Za C przemawia dodatkowo zachowanie obsługi rzek na istniejących małych wyspach. Profil wspiera rekomendację kierunkowo, przy czterech czystych przykładach w §3.2.
- **Warstwa 2 — źródła i kompletność.** Proponent 2 wygrywa za zgodność z raportem, pełny format, sprawdzalne granice i testy negatywne. Doprecyzowano, że w B próg jest warunkiem objęcia bramką, a jego osiągnięcie nie wystarcza do wygenerowania drzewa. Proponent 1 trafnie zaznacza zależność od geometrii i otwartą kwestię wykonalności limitu 7 w C. Synteza zachowuje obie uwagi. Dane 168 × 120 są wynikami wcześniejszych prób, więc wymagają powtórzenia. Czasy raportu pochodzą z przebiegów niewyłącznych, a akceptacja wydajności pozostaje otwarta.
- **Werdykt.** Synteza oparta na projekcie 2. Pytanie dotyczy dodatkowej decyzji o najmniejszych wyspach i pozostawia zatwierdzoną hybrydę 2+3 jako punkt wyjścia.

Źródła — `098484ff:dyspozycje/autobot/runs/R-WEB-MAP-RIVER-HYBRID-Q40/00-decision.md`, `098484ff:dyspozycje/autobot/runs/R-WEB-MAP-RIVER-HYBRID-Q40/10-operator.md`, `dyspozycje/PROFIL-DECYZYJNY-MACIEJ.md` §3.2, `docs/decyzje/R-PROC-AUTOBOT-ABC-TURNIEJ.md`.
