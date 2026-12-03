## Naruszenia

**PROJEKT 1**
- Meta-uwagi o procesie, których zasady zabraniają: "Obecny kandydat nie przeszedł kontroli końcowej, więc bez decyzji temat stoi", "Kandydat jest zablokowany", "problem wymaga osobnego tematu", "wymagany jest oglądany przegląd wyglądu rzek". Ostatnie zdanie to dodatkowo wymyślony wymóg procesowy spoza FAKTY.
- Żargon w tekście opcji: "kandydat", "kontrola końcowa", "ziarno losowania", "wariant pośredni".
- Wariant C twierdzi, że odstępy są "do 13 pól (większe nie były mierzone)". FAKTY podaje w kierunku 3 zakres 13–16 pól, a na mapach z regułą największy odstęp wynosił 14–16 pól. Liczba jest zaniżona, więc wariant C wygląda łagodniej, niż pokazuje pomiar.
- Wymyślone lub niepoparte twierdzenia:
  - "Ujścia ... rozmieszczone równomiernie" (wariant A). FAKTY mówi tylko o limicie 7 pól, nie o równomierności.
  - "Za: zmiana jest mała" (wariant A).
  - "na dużych lądach część obszaru może być dalej od rzeki" (wariant C).
  - "cel zależy od wielkości lądu" (wariant C), jako skutek przyjęty bez podstawy.
- Brakuje wyraźnego zdania pytającego. Jest "Cel", ale nie ma sformułowanej decyzji do podjęcia.
- Zalety: poprawnie podaje 13 pól (ląd pangea 7056 pól oraz ląd 1011 pól) i 8 pól (ląd 2005 pól), oznacza "nie zmierzono" i nie twierdzi, że zgłoszony problem został odtworzony.

**PROJEKT 2**
- Niespójność liczb. Wariant B mówi "nawet o 13 pól", a wariant C "nawet do 16 pól", choć oba opisują ten sam obecny stan. FAKTY podaje 13–16 pól.
- Wariant A w opisie dla gracza: "Na największych lądach ujścia będą rozmieszczone w odstępach do 7 pól, zgodnie z zasadą". To przesadna pewność, bo pomiar obejmuje cztery mapy i jedną wersję kodu. Zastrzeżenie pojawia się dopiero w "Przeciw" i w rekomendacji.
- "Obecna wersja gry" opisuje wynik zmierzony na kodzie zgłoszonym do kontroli, a nie na tym, co jest w grze. To niedokładność.
- Pytanie otwierające jest jednym bardzo długim zdaniem z trzema odgałęzieniami. Czyta się ciężko na głos.
- Wymyślone lub niepoparte twierdzenia:
  - "Główna przyczyna" (FAKTY: zmierzona przyczyna, ale dla jednej wersji i jednego losowania).
  - "ta jedna strefa decyduje, czy zasada odstępów działa" w "Dlaczego teraz".
  - "Krótkie rzeki będą rzadsze" (wariant C).
  - "w opisie zasad" (wariant C).
- Zalety: brak meta-uwag o procesie, liczby 112→16 i lądy ponad limitem "1, 1, 2, 2 → 0" zgodne z FAKTY, szczegóły z odnośnikami wydzielone, ostrożna rekomendacja z "nie zmierzono". Nie twierdzi, że problem zgłoszony przez właściciela został odtworzony.

Zwycięzca: SYNTEZA (struktura i brak meta-uwag z Projektu 2, szczegóły pomiarowe z Projektu 1, liczby ujednolicone na 13–16 pól, przesadne sformułowania usunięte)

## Pytanie finalne

**Temat:** R-WEB-MAP-RIVER-HALO-VS-MOUTH-GAP-DECISION-Q53

**Pytanie:** Co zrobić z ochronnym pasem wokół dużych rzek: zostawić go bez zmian, zawęzić do samego pola dużej rzeki, czy przyjąć większe odstępy między ujściami na największych lądach i zmienić ustalony limit?

**Sytuacja:** Ustalono, że krótkie rzeki wpadające samodzielnie do morza mają rozmieszczać ujścia na jednym lądzie najwyżej 7 pól od siebie. Obecna zasada nie pozwala krótkiej rzece wejść na pole dużej rzeki ani na pola obok niej. Dzięki dodaniu krótkich rzek odstępy mocno spadły. Na przykład na mapie 168 na 120 pól największy odstęp zmniejszył się ze 112 do 16 pól. Mimo to na 1–3 największych lądach odstępy sięgają jeszcze 13–16 pól, więc limit 7 pól nie jest spełniony. Gdy pas ochronny wyłączono, na czterech zmierzonych mapach limit 7 pól był spełniony na każdym lądzie.

**Cel:** Ustalić, jak blisko dużej rzeki może przebiegać krótka rzeka i czy limit 7 pól ma obowiązywać także na największych lądach.

**Dlaczego teraz:** Układ rzek jest już ustalony, a zmierzono, że to właśnie pas ochronny jest przyczyną niespełnionego limitu na największych lądach. Do czasu tej decyzji limit pozostaje niespełniony.

**A. Zawęzić pas do samego pola dużej rzeki (Rekomendowane)**
- Co zobaczy gracz: krótkie rzeki mogą biec tuż obok dużych, ale nie wejdą na ich pole. Na zmierzonych mapach ujścia na każdym lądzie leżały w odstępie do 7 pól.
- Za: ustalony limit 7 pól zostaje zachowany i na zmierzonych mapach jest spełniony.
- Za: duże rzeki nadal nie są zajmowane przez krótkie rzeki.
- Przeciw: nie oceniono wyglądu. Krótka rzeka tuż obok dużej może wyglądać jak jej odnoga.
- Przeciw: zmierzono cztery mapy, po jednym losowaniu na mapę. Wersja pośrednia (węższy pas) nie była mierzona.
- Konsekwencja implementacyjna: zmienić regułę rozmieszczania krótkich rzek tak, by blokowała tylko pole dużej rzeki, a nie jego sąsiadów.
- Konsekwencja testowa: sprawdzenie odstępu ujść powinno przejść na zmierzonych mapach. Sprawdzenie ochrony pasa wokół dużej rzeki trzeba przepisać. Czasu generowania map bez pasa nie zmierzono.

**B. Zostawić pas bez zmian**
- Co zobaczy gracz: duże rzeki mają wokół siebie szerszy pas wolny od krótkich rzek, wygląd jak dziś. Na 1–3 największych lądach ujścia mogą być oddalone o 13–16 pól.
- Za: wygląd dużych rzek się nie zmienia i jest znany.
- Za: nie trzeba przepisywać sprawdzenia ochrony pasa.
- Przeciw: limit 7 pól nie jest spełniony na największych lądach.
- Przeciw: na największych lądach ujścia są rzadsze, niż ustalono.
- Konsekwencja implementacyjna: brak zmian w rozmieszczaniu rzek.
- Konsekwencja testowa: sprawdzenie odstępu ujść nadal nie przechodzi na największych mapach.

**C. Przyjąć większe odstępy i zmienić limit dla największych lądów**
- Co zobaczy gracz: wygląd rzek jak dziś, a na największych lądach ujścia oddalone o 13–16 pól (tyle zmierzono, większe wartości nie były badane).
- Za: wynik zgadza się z tym, co faktycznie generuje gra.
- Za: nie trzeba zmieniać reguły rozmieszczania rzek.
- Przeciw: oznacza odejście od ustalonego limitu 7 pól, przynajmniej dla największych lądów.
- Przeciw: na największych lądach ujścia są rzadsze, niż pierwotnie zakładano.
- Konsekwencja implementacyjna: zmienić wartość limitu odstępów dla największych lądów.
- Konsekwencja testowa: sprawdzenie odstępu ujść trzeba przepisać na nowy limit. Sprawdzenie ochrony pasa bez zmian.

**Rekomendacja:** Wariant A. Jest jedynym, który w zmierzonym zakresie (cztery mapy, jedno losowanie na mapę) spełnia limit ustalony wcześniej, bez zmiany tej decyzji. Wariant B zostawia limit niespełniony, a wariant C go zmienia. Nie zmierzono wyglądu wariantu A, czytelności dużych rzek, wariantu pośredniego ani czasu generowania map.

**Szczegóły:** Źródło: raport obrony, runda 2 tematu R-WEB-MAP-RIVER-Q47B-COAST-STREAMS-Q1, kod 8063aa973. Pomiary: mapy 168×120 (kontynenty, pangea, Ziemia) i 84×60 (kontynenty). Najgorsze odstępy z obecną regułą: 13 pól (pangea 7056 pól; ląd 1011 pól) i 8 pól (ląd 2005 pól). Po wyłączeniu reguły największy odstęp na mapach spadł do 7 pól (z 16, 15, 16 i 14), a liczba lądów ponad limitem z 1, 1, 2, 2 do 0. Do przepisania w wariancie A: sprawdzenie limitu odstępu ujść i sprawdzenie ochrony otoczki rzeki głównej.