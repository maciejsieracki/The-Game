## Naruszenia

**PROJEKT 1**
- Wymyślony fakt: "Od 4 grudnia" (Sytuacja i wariant B: "jak przed 4 grudnia"). FAKTY podają 4 grudnia tylko jako datę zgłoszenia właściciela. Daty wdrożenia nie podają, tylko numer wdrożenia w Szczegółach.
- Wariant C, "Za": "możliwość gracza pozostaje bez zmian" nie ma w FAKTY. To domysł.
- Wariant C, "Za": "kierunek zmniejsza liczbę lasów zajętych obozami" jest podany jako zaleta, choć skutek nie został zmierzony. Pytanie samo zaznacza, że nie zmierzono, ale to słaby argument.
- Wariant B, konsekwencja testowa: "oczekiwane liczby ... się zmienią" to przewidywanie, którego FAKTY nie zmierzyły.
- Poza tym: brak przesadnej pewności, brak twierdzenia o odtworzeniu zgłoszenia właściciela. Liczby 13/13, 46/46, 13/13 i 25 zamiast 27 są zgodne z FAKTY. Nie ma szacunków czasu pracy. Nazwy plików są tylko w Szczegółach.

**PROJEKT 2**
- Meta-uwaga o procesie: dopisek "Uwaga dla orkiestratora" na końcu. Zasady tego zakazują.
- Skrót "AI" w tytule i w całym tekście pytania. Przy zakazie żargonu powinno być "komputerowi przeciwnicy".
- Przesada w wariancie A: "na części map komputer wytnie mniej lasów". Zmierzono to tylko na jednej mapie z pięciu.
- Przesada w wariancie B: "komputer rozwija się tak samo jak przed zmianą (w tym zakresie)". Wpływu na rozwój nie zmierzono.
- Wariant C, "Za": "może być bliżej tego, czego oczekuje gracz, jeśli obozy komputera są uznawane za nadmiarowe". To wymyślone, w FAKTY nie ma żadnej takiej przesłanki.
- Rekomendacja: "Wybierz B, jeśli chcesz, żeby komputer rozwijał się dokładnie jak przed zmianą" powtarza to samo niezmierzone twierdzenie o rozwoju.
- Pominięcie jest poprawne: sam P2 zauważył, że "a więcej obozów" z FAKTY przeczy zmierzonym 13/13 i nie przeniósł tego do pytania.

Obaj poprawnie wzięli z FAKTY liczbę 13/13. Ani P1, ani P2 nie twierdzi, że problem właściciela został odtworzony.

Zwycięzca: SYNTEZA (struktura i ostrożność z P1, bez daty i bez żargonu, z poprawkami z P2 w opisie "Co zmierzono")

## Pytanie finalne

# Pytanie do właściciela: R-WEB-AI-HUNTING-CAMP-BEFORE-LOGGING-PRIORITY-DECISION-Q68

**Pytanie:** Czy komputerowi przeciwnicy mają nadal stawiać obóz łowiecki na lesie przed jego wycięciem, czy mają najpierw wycinać las?

**Sytuacja w grze:** Po ostatniej zmianie gracz może postawić obóz łowiecki na każdym lesie w granicach swojego państwa, a nie tylko przy tartaku. Komputerowi przeciwnicy mają te same zasady. Dziś stawiają obóz na lesie wcześniej, niż go wytną.

Zmierzyłem to na 40 turach przeciwników, na pięciu mapach (nie sprawdzano innych map ani dłuższych partii):
- Łącznie obozów łowieckich: 13 przed zmianą i 13 po niej. Rozłożyły się jednak inaczej między mapami.
- Pastwisk: 46 przed i 46 po. Tartaków: 13 przed i 13 po.
- Na czterech mapach liczba wyciętych lasów bez zmian.
- Na jednej mapie przeciwnicy wycięli 25 lasów zamiast 27, bo dwa lasy zajęli obozami.
- Przyczyna jest potwierdzona: na tym samym lesie przeciwnik wybiera obóz wcześniej niż wyrąb.

Nie zmierzono: wpływu na drewno, rozwój przeciwników, bitwy ani zachowania w partii dłuższej niż 40 tur.

**Cel:** Wybrać, jak mają postępować komputerowi przeciwnicy na lesie, który mogą wyciąć albo zająć obozem.

**Dlaczego teraz:** Zmiana już działa w grze. Trzeba zdecydować, czy przeciwnicy zostają przy obecnym zachowaniu.

**Wariant A (Rekomendowane): zostawić tak, jak jest.** Przeciwnicy stawiają obóz na dostępnym lesie, zanim go wytną.
- Co zobaczy gracz: na czterech z pięciu zmierzonych map nic się nie zmienia. Na jednej przeciwnicy zostawiają dwa lasy niewycięte, bo stoją na nich obozy.
- Za: różnica jest mała (dwa lasy na jednej z pięciu map), a łączna liczba obozów się nie zmieniła.
- Za: jedna kolejność ulepszeń dla gracza i przeciwników jest prostsza w utrzymaniu.
- Przeciw: na jednej zmierzonej mapie przeciwnicy mają o dwa lasy mniej do wycinki.
- Przeciw: nie zmierzono, czy ta różnica wpływa na drewno, rozwój i bitwy przeciwników.
- Konsekwencja implementacyjna: brak zmian w grze.
- Konsekwencja testowa: brak zmian. Obecne pomiary zostają w mocy.

**Wariant B: przywrócić przeciwnikom wyrąb przed obozem.** Przeciwnicy najpierw wycinają las, a obóz stawiają później. Gracz nadal może postawić obóz na każdym lesie.
- Co zobaczy gracz: przeciwnicy zachowują się w tym zakresie jak przed zmianą. Gracz nie traci nowej możliwości.
- Za: usuwa potwierdzoną przyczynę różnicy w liczbie wyciętych lasów. Czy liczba wróci do poprzedniej, trzeba dopiero zmierzyć.
- Za: gracz zachowuje możliwość budowy obozu na każdym lesie.
- Przeciw: gracz i przeciwnicy mają wtedy dwie różne kolejności ulepszeń do utrzymania.
- Przeciw: skutek dla rozwoju przeciwników nie został zmierzony, a pomiar trzeba powtórzyć na kilku mapach.
- Konsekwencja implementacyjna: zmiana kolejności ulepszeń tylko dla komputerowych przeciwników. Reszta gry bez zmian.
- Konsekwencja testowa: pomiar 40 tur na kilku mapach trzeba powtórzyć. Obecne wyniki przestają obowiązywać.

**Wariant C: ograniczyć obozy przeciwników (kierunek).** Przeciwnicy budują obozy łowieckie rzadziej niż dziś. Zasady tego ograniczenia nie są jeszcze zaprojektowane.
- Co zobaczy gracz: mniej obozów łowieckich u przeciwników. Ile i gdzie, nie ustalono ani nie zmierzono.
- Za: kierunek ma zmniejszyć liczbę lasów zajmowanych obozami przeciwników, ale żaden skutek nie został zmierzony.
- Za: daje więcej kontroli nad tym, ile obozów budują przeciwnicy, a możliwości gracza dotyczyć nie musi.
- Przeciw: brak zmierzonego skutku i konkretnych zasad, więc nie wiadomo, ile obozów i gdzie.
- Przeciw: nie wiadomo, jak ograniczenie wpłynie na rozwój przeciwników.
- Konsekwencja implementacyjna: najpierw trzeba zaprojektować zasady (np. limit obozów przeciwnika albo zakaz na lasach przeznaczonych do wycinki). Czasu pracy nie oszacowano.
- Konsekwencja testowa: pomiary zaczynają się od zera i wymagają nowych zasad.

**Rekomendacja: Wariant A.** Zmierzona różnica jest mała (dwa lasy na jednej z pięciu map), a łączna liczba obozów się nie zmieniła. Wariant A nie wymaga zmian w grze ani nowych pomiarów i zachowuje jedną kolejność ulepszeń. Wariant B warto wybrać, jeśli zależy Ci na tym, by przeciwnicy w tym zakresie zachowywali się dokładnie jak przed zmianą, ale wymaga on powtórnego pomiaru i dwóch kolejności do utrzymania. Wariant C wymaga najpierw zaprojektowania zasad.

**Szczegóły (dla orkiestratora, nie do czytania na głos):** ID tematu R-WEB-AI-HUNTING-CAMP-BEFORE-LOGGING-PRIORITY-DECISION-Q68; źródło faktów: dyspozycje/autobot/runs/R-WEB-AI-HUNTING-CAMP-BEFORE-LOGGING-PRIORITY-DECISION-Q68/FAKTY.md; wdrożenie: FALA 962 (main a806667b2); lista kolejności ulepszeń AI: AI_IMPROVEMENT_PRIORITY w auto-improvements.ts; źródło zmiany: refs/keep/OBOZ-r2-cand 420acdf258b8591f7e2f861bbf77d397589f98aa, FC r2 84c0a319265c028867046264dfb8e0d48ab5eb06; ziarna: 42, 2026, 7, 555, 1337 (wyrąb −2 na ziarnie 1337); nie zmierzono: wpływu na wyniki partii przeciwników, innych ziaren, partii dłuższych niż 40 tur, zachowania w 100 turach.