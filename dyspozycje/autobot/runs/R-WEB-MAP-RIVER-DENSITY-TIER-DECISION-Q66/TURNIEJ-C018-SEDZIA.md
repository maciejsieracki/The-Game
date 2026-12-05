## Naruszenia

**PROJEKT 1**
- Liczby zgodne z FAKTY (Mały 600/570/583, pola 6459/6279/6595, po zmianie 619/6854; Standardowy 1242/1221/1210, pola 15749/16245/16195). Różnica 36 rzek, ok. 4 na 100 wobec obecnego Dużo i ok. 9 na 100 wobec Normalnie wyliczona poprawnie z liczb bezwzględnych (nie powtarza błędnego "+6,5%" z FAKTY). Nie twierdzi, że problem właściciela został odtworzony. Brak szacunków czasu.
- Wymyślone/wnioskowane poza FAKTY: wariant B "Decyzja jest odwracalna"; "najmniejsza zmiana" w rekomendacji; "brak ryzyka dla trwających prac nad generatorem rzek" (FAKTY mówi tylko, że zmiana wejdzie razem z generatorem rzek).
- Obietnica "Ten błąd poprawimy osobno" (FAKTY: tylko "kandydat do następnej fali").
- Wariant B i C: "żaden gracz nie dostaje innego świata niż dziś" jest nieścisłe. Po poprawce opisu gracz wybierający Dużo i tak dostanie inne mapy niż dziś (dziś dostaje Normalnie). Nie ma też informacji, że na małych mapach Dużo i tak daje nieco więcej rzek niż Normalnie.
- Drobne: "wariantu Dużo" myli się z wariantami A/B/C; meta o procesie ("czerwone sprawdzenie zostanie w kolejnych raportach"); w Szczegółach meta-uwaga o rozbieżności FAKTY (dopuszczalna tylko poza tekstem pytania). Brak zakazanych skrótów w treści pytania.

**PROJEKT 2**
- Liczby zgodne z FAKTY; "ok. 9%" poprawne; nie twierdzi odtworzenia problemu właściciela; brak szacunków czasu.
- Zakazane słowa żargonowe: wielokrotnie "fala/falą/fali" ("wejdzie jedną falą", "przed falą", "bramka tej fali pozostaje niezamknięta", "przy falie"), "bramka", "repo" ("repo ma znany błąd"). Literówka "falie".
- Przesadna pewność / twierdzenia sprzeczne z faktami: A "suwak robi to, co obiecuje, dla każdej wartości" i rekomendacja "Suwak wtedy robi to, co obiecuje" (Mało nadal ma więcej rzek niż Normalnie, Standardowy niezmierzony, sam projekt to przyznaje w Przeciw); "czytelny, różny efekt każdej z trzech wartości" (Mało 600 > Normalnie 570, nie jest monotoniczne); "dobrze zmierzona" (5 ziaren, tylko Mały); "więcej wody" (FAKTY mówi o rzekach/polach rzek, nie o wodzie).
- Spoza FAKTY: B "nie trzeba czekać na falę generatora rzek"; A "sprawdzić pozostałe sprawdzenia map".
- Wariant B: "nikt nie dostaje innej mapy niż dziś" (to samo nieścisłe co w P1).
- Uwagi dla orkiestratora poza tekstem pytania: poprawne, ale nie wchodzą do pytania.

Zwycięzca: 1 (z poprawkami: usunąć niepotwierdzone twierdzenia, doprecyzować B/C, usunąć meta)

## Pytanie finalne

### R-WEB-MAP-RIVER-DENSITY-TIER-DECISION-Q66: ile rzek ma dawać ustawienie „Dużo” w suwaku gęstości rzek

**Sytuacja.** W kreatorze nowej gry suwak gęstości rzek ma trzy wartości: Mało, Normalnie, Dużo. Wyższa wartość ma oznaczać gęstszą sieć rzek, ale tak nie jest. Na pięciu testowych mapach małych: Mało 600 rzek, Normalnie 570, Dużo 583 (pól zajętych przez rzeki: 6459, 6279 i 6595). Na pięciu testowych mapach standardowych: Mało 1242 rzek, Normalnie 1221, Dużo 1210 (pól z rzekami: 15749, 16245 i 16195). Przy Dużo jest więc na standardowych mapach mniej rzek niż przy Normalnie. Dziś nikt nie dostaje prawdziwego Dużo z kreatora, bo błąd w opisie opcji sprawia, że wybór Dużo działa jak Normalnie. Po poprawce tego błędu gracz zacznie dostawać prawdziwe Dużo. Pomiar wskazał jako główną przyczynę to, że przy Dużo generator surowiej akceptuje kształt rzeki niż przy Normalnie. Zbadano tylko małe mapy; przyczyna tego, że przy Mało jest więcej rzek niż przy Normalnie, nie została zbadana.

**Cel.** Zdecydować, czy Dużo ma dawać wyraźnie gęstszą sieć rzek niż Normalnie, nawet jeśli zmieni to mapy graczy, którzy je wybiorą.

**Dlaczego teraz.** Po poprawce opisu opcji gracze zaczną dostawać prawdziwe Dużo. Zmiana rzek wejdzie do gry razem z dalszymi pracami nad generatorem rzek i po osobnej zgodzie właściciela. Automatyczne sprawdzenie gęstości rzek dziś nie przechodzi, więc trzeba wiedzieć, czy poprawiać mapy, czy oczekiwanie.

**Pytanie.** Jak ma działać Dużo w suwaku rzek?

#### Wariant A: Dużo daje więcej rzek niż dziś (Rekomendowane)
- **Co zobaczy gracz:** na małych mapach przy Dużo 619 rzek zamiast 583 (o 36 więcej na pięciu mapach), około 4 na 100 więcej pól z rzekami niż dziś przy Dużo (6854 zamiast 6595) i około 9 na 100 więcej niż przy Normalnie. Dużo wyprzedza wtedy Mało (619 wobec 600), ale Mało nadal ma więcej rzek niż Normalnie. Mało i Normalnie się nie zmieniają. Skutek na standardowych i większych mapach nie zmierzony.
- **Za:** na małych mapach różnica między Normalnie a Dużo staje się wyraźna i zgodna z obietnicą suwaka dla Dużo.
- **Za:** zmieniają się tylko mapy z ustawieniem Dużo.
- **Przeciw:** mapy wszystkich graczy, którzy wybiorą Dużo, będą inne niż przy dzisiejszym generatorze.
- **Przeciw:** na standardowych mapach dziś Dużo ma mniej rzek niż Normalnie; czy obniżenie progu to naprawi, nie zmierzono.
- **Przeciw:** odwrócenie przy Mało zostaje i wymaga osobnego pomiaru.
- **Konsekwencja implementacyjna:** zmiana jednej liczby w domyślnych ustawieniach generatora map dla Dużo (próg akceptacji rzeki z 8 na 6); wejdzie razem z pracami nad generatorem rzek.
- **Konsekwencja testowa:** automatyczne sprawdzenie gęstości rzek, które dziś nie przechodzi, powinno przejść na małych mapach. Przed wdrożeniem trzeba powtórzyć pomiar na standardowych mapach i sprawdzić pozostałe testy map.

#### Wariant B: generator bez zmian, zmienia się oczekiwanie sprawdzenia
- **Co zobaczy gracz:** Dużo zachowuje się tak, jak mierzono: na małych mapach nieco więcej rzek niż Normalnie (583 wobec 570), na standardowych mniej (1210 wobec 1221). Suwak nie rośnie równo.
- **Za:** generator rzek się nie zmienia, więc nie ma dodatkowego ryzyka zmiany map poza skutkiem poprawki opisu opcji.
- **Za:** nie ma zależności od prac nad generatorem rzek.
- **Przeciw:** obietnica suwaka nadal nie jest dotrzymana, a gracz wybierający Dużo na standardowej mapie może dostać mniej rzek niż przy Normalnie.
- **Przeciw:** sprawdzenie przestanie pilnować, że Dużo jest gęstsze niż Normalnie, więc zabezpieczenie słabnie.
- **Konsekwencja implementacyjna:** bez zmian w generatorze; zmienia się tylko oczekiwanie w sprawdzeniu gęstości rzek.
- **Konsekwencja testowa:** sprawdzenie przechodzi, ale jest słabsze; pozostałe testy map bez zmian.

#### Wariant C: zostaje jak jest
- **Co zobaczy gracz:** po poprawce opisu Dużo daje na małych mapach nieco więcej rzek niż Normalnie, a na standardowych mniej (1210 wobec 1221). Suwak bez zmian.
- **Za:** brak zmian w kodzie i w generatorze.
- **Za:** decyzję można odłożyć do pomiarów na większych mapach (nie zmierzono).
- **Przeciw:** obietnica suwaka zostaje niedotrzymana, a gracz może uznać to za błąd.
- **Przeciw:** sprawdzenie gęstości rzek nadal nie przechodzi.
- **Konsekwencja implementacyjna:** brak.
- **Konsekwencja testowa:** niezaliczone sprawdzenie zostaje do osobnej decyzji.

**Rekomendacja: wariant A.** To jedna prosta zmiana ustawienia, a jej skutek został zmierzony na pięciu małych mapach: więcej rzek i pól z rzekami przy Dużo bez zmian dla Mało i Normalnie. Naprawia obietnicę suwaka dla Dużo przynajmniej na małych mapach. B i C zostawiają obietnicę niespełnioną. Zastrzeżenie: skutek na standardowych i większych mapach oraz przyczyna odwrócenia przy Mało nie zostały zmierzone i wymagają osobnych pomiarów.

Szczegóły: źródło faktów: dyspozycje/autobot/runs/R-WEB-MAP-RIVER-DENSITY-TIER-DECISION-Q66/FAKTY.md; pomiar refs/keep/WORLDDENSITY-r1-cand = f17070d5acae335d2e273139f7963f608af1aded, raport 630142e47aa4eac20a6357a4bd46527dc2f75633; próg akceptacji rzeki w newGameMapDefaults.ts:342 (Mało/Normalnie/Dużo = 5/6/8); pomiar izolacji tylko na rozmiarze Mały, 5 ziaren; hipoteza o minimalnej długości rzeki 35 obalona (583 wobec 565 rzek); w FAKTY "+6,5% pól rzek wobec obecnego Dużo" nie zgadza się z liczbami (6595 do 6854 to ok. +3,9%), w pytaniu użyto liczb bezwzględnych; wspólny plik z generatorem rzek (Q56/Q59/Q61).