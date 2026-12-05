## Naruszenia

**PROJEKT 1**
- Twierdzenia spoza FAKTY.md:
  - "Wymagany będzie ponowny pomiar scenariuszy w trybie ręcznym" (konsekwencja testowa B).
  - "B ogranicza ją tylko w jednym kroku po ciosie, bo sam rozkaz ruchu nadal wydaje gracz" (rekomendacja).
  - "w tym jednym kroku gracz ma przewagę" (przeciw A).
  - "Testy równości zasad gracza i komputera" oraz "oczekiwane przesunięcie zamiast pozostania" (konsekwencja testowa A i B). FAKTY nie podają, jakie testy istnieją ani co dokładnie by się zmieniło.
  - "najwyżej trzeba go opisać w dokumentacji reguł" (konsekwencja implementacyjna A).
  - Opis "oczekiwane przesunięcie" przeczy samej regule B, bo jednostka ma też stać, gdy nie ma lepszego kąta.
- Przesadna pewność: "W trybie automatycznym wybór nie zmienia wyniku" (rekomendacja). FAKTY mówią tylko, że przy zamianie stron gracza i komputera przebieg jest identyczny w 15 z 15 przebiegów (3 scenariusze, ziarna 1–5). To nie jest pomiar wpływu wyboru A albo B.
- Dwa przeciw dla B są bliskie sobie ("traci kontrolę" i "gra sama przesuwa"). Dwa za dla B są częściowo spekulacyjne: "wynik bitwy łatwiejszy do zrozumienia".
- Zdanie "Pomiar objął tylko 2 ziarna losowe" stoi bez wskazania, że chodzi o tryb ręczny z grającym graczem. Bez tego czytelnik może uznać, że pomiar 15 z 15 też obejmował tylko 2 ziarna.
- Słowo "ziarna" jest żargonem. W Szczegółach jest meta-dopisek "(nie czytać na głos)".
- Zalety: rekomendowany wariant jest pierwszy. Reguła kąta jest wyjaśniona po ludzku (front→bok/tył, bok→tył, tył nigdzie). Nie ma szacunków czasu pracy. Nie twierdzi, że problem zgłoszony przez właściciela odtworzono. Są dwa warianty.

**PROJEKT 2**
- Kolejność: wariant A jest pierwszy, a rekomendowany B jest drugi. To łamie zasadę "rekomendowany pierwszy". Pytania w formie pytania brak: jest tylko tytuł z identyfikatorem tematu.
- Żargon i nazwy mechanizmów w tekście głównym: "regułą pełnego ruchu" (Dlaczego teraz), "ziarnach". Daty w formacie 2026-12-05. Odsyłacz "(szczegóły niżej)" w opisie wariantu.
- Twierdzenia spoza FAKTY.md:
  - "Zmiana dotyczy jednego miejsca w kodzie bitwy".
  - "Trzeba też dodać kontrolę, że jednostka gracza... stoi lub przesuwa się".
  - "Komputer może pokazać ruch, którego gracz sam nie wykonuje, więc gra jest niespójna w odczuciu".
  - "wcześniej mógł tego nie oczekiwać".
- Przeciw B ("w zmierzonym zakresie nie wiadomo, jak często ten krok zmieni wynik") to luka pomiarowa, a nie skutek dla gracza. Konsekwencja testowa A ("Nie zmierzono, czy jakiekolwiek testy wymagałyby nowych przypadków") jest pusta.
- Nie wyjaśnia, na czym polega "lepszy kąt" (front→bok/tył, bok→tył, tył nigdzie). Gracz nie wie, co dokładnie zmienia B.
- Rekomendacja "tę decyzję trzeba podjąć na podstawie zasady, a nie danych" jest sensowna. Wpisanie "Nie rekomendowane" przy A jest zbędne.
- Zalety: poprawnie podaje, że 2 ziarna dotyczą trybu ręcznego z grającym graczem. Nie podaje szacunków czasu i nie twierdzi, że problem odtworzono.

Zwyciezca: SYNTEZA (baza: projekt 1, bez twierdzeń spoza faktów i z poprawioną precyzją pomiarów)

## Pytanie finalne

# R-WEB-BATTLE-MANUAL-ORDER-AFTER-STRIKE-SAME-RULE-DECISION-Q70

**Pytanie:** Gdy sam wydasz jednostce rozkaz w bitwie, czy po jej ciosie ma ona stosować tę samą regułę co jednostki komputera (stanąć albo przesunąć się pod lepszy kąt do tego samego wroga), czy ma zostać wyjątek: po ciosie robi tylko to, co jej rozkażesz?

**Sytuacja:** Po ciosie jednostka komputera stoi w miejscu, chyba że może ustawić się pod lepszym kątem do tego samego wroga. Przesuwa się wtedy z frontu na bok lub tył, albo z boku na tył. Z tyłu nie przesuwa się nigdzie. Tak samo działa jednostka gracza, której gracz nie wydał ręcznego rozkazu. Jednostka z ręcznym rozkazem gracza jest dziś z tej reguły wyjęta: po ciosie nie przesuwa się sama, nawet gdyby mogła stanąć pod lepszym kątem. Wyjątek wynika z decyzji z 15 listopada 2026, która dawała pierwszeństwo ręcznemu rozkazowi gracza. 5 grudnia 2026 ustalono, że te same zasady mają dotyczyć gracza i komputera.

**Cel:** Rozstrzygnąć, czy gracz ma zachować pełną kontrolę nad jednostką po ciosie, czy jednostki gracza i komputera mają po ciosie grać według tych samych zasad.

**Dlaczego teraz:** Zasada „te same reguły dla gracza i komputera" została ogłoszona 5 grudnia 2026. Bez decyzji nie wiadomo, czy wyjątek dla ręcznego rozkazu ma zostać.

**Co zmierzono, a czego nie:** W trybie automatycznym bitwy (bez ręcznego sterowania) zamiana strony gracza nie zmienia przebiegu: 15 z 15 przebiegów jest identycznych (3 scenariusze, pięć losowych wariantów każdy). Nie zmierzono wpływu wariantów na wynik bitew w trybie ręcznym. Tryb ręczny z grającym graczem sprawdzono tylko częściowo, na dwóch losowych wariantach przebiegu.

### B (Rekomendowane): ta sama reguła co dla komputera
- **Co zobaczy gracz:** po ręcznym rozkazie i ciosie jednostka stoi albo sama przesuwa się pod lepszy kąt do tego samego wroga, tak jak jednostka komputera. Gracz traci pełną kontrolę nad tym jednym krokiem po ciosie.
- **Za:** gracz i komputer grają według tych samych zasad, zgodnie z zasadą z 5 grudnia.
- **Za:** w grze jest o jeden wyjątek mniej, więc zachowanie jednostek jest bardziej spójne.
- **Przeciw:** po ciosie jednostka może się znaleźć w innym miejscu, niż gracz by chciał.
- **Przeciw:** gracz może odnieść wrażenie, że gra sama porusza jego jednostką po wydaniu rozkazu.
- **Konsekwencja implementacyjna:** trzeba usunąć wyjątek dla ręcznego rozkazu z reguły ruchu po ciosie, tak by jednostka gracza podlegała tej samej regule co jednostki komputera. Dotyczy to części bitwy odpowiedzialnej za ruch po ciosie.
- **Konsekwencja testowa:** testy obecnego wyjątku trzeba zmienić na wspólną regułę i dodać sprawdzenie, że jednostka z ręcznym rozkazem zachowuje się po ciosie jak jednostka komputera. Które testy dokładnie się zmienią, nie zmierzono.

### A: zostawić wyjątek
- **Co zobaczy gracz:** bez zmian. Jednostka z ręcznym rozkazem po ciosie zostaje tam, gdzie ją ustawiono, a jeśli gracz chce ją przesunąć, robi to sam.
- **Za:** gracz ma pełną kontrolę nad każdym krokiem jednostki, zgodnie z decyzją z 15 listopada.
- **Za:** nic nie zmienia się w zachowaniu, które gracz już zna.
- **Przeciw:** jednostka gracza z ręcznym rozkazem nie skorzysta z lepszego kąta, z którego skorzystałaby jednostka komputera. Po ciosie obie strony grają więc według różnych zasad.
- **Przeciw:** zasada z 5 grudnia nie jest w tym przypadku spełniona.
- **Konsekwencja implementacyjna:** brak zmian w zasadach ruchu po ciosie. Wyjątek zostaje w kodzie bitwy.
- **Konsekwencja testowa:** testy obecnego wyjątku zostają bez zmian. Nie zmierzono, czy trzeba będzie dodać nowe przypadki.

**Rekomendacja: B.** Zasada z 5 grudnia mówi wprost, że gracz i komputer mają działać według tych samych reguł, a tylko B to spełnia. Koszt B to utrata kontroli nad jednym krokiem po ciosie jednostki z ręcznym rozkazem. Jego wpływu na wyniki bitew w trybie ręcznym nie zmierzono, więc decyzja opiera się na zasadzie, a nie na danych.

**Szczegóły:** wcześniejsza decyzja Q64=A z modyfikacją (reguła kąta po ciosie); audyt R-WEB-BATTLE-PLAYER-VS-AI-RULE-SYMMETRY-AUDIT-Q1 (refs/keep/SIDESYM-r1-fc = de618fa90da2a3a9fc5efa58fa9009b93e6cef35, wiersze 1, 5, 6); kod: battleScene.ts ok. linii 9331; źródło faktów: FAKTY.md w dyspozycje/autobot/runs/R-WEB-BATTLE-MANUAL-ORDER-AFTER-STRIKE-SAME-RULE-DECISION-Q70/.