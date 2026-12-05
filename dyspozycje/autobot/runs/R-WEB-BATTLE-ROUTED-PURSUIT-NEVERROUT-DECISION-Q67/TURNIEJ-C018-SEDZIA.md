## Naruszenia

**PROJEKT 1**
- Nazwa wewnętrznego tematu "Q64" pada w treści wariantu A (Konsekwencja testowa), a nie w linii Szczegóły. Zakazany odnośnik.
- Nazwa jednostki testowej ("Chaska") i "stary sprawdzian" pojawiają się w treści opcji. To opis mechanizmu testowego, nie skutku dla gracza.
- Wymyślone twierdzenia spoza FAKTY:
  - wariant B, Za: "przegrywający ma więcej tur na manewr". FAKTY tego nie mierzy.
  - wariant B, Przeciw: "Nie zmierzono, czy obecne sprawdziany pilnują zachowania zgłoszonego przez właściciela". FAKTY nie zawiera takiego zdania.
  - wariant A, Przeciw: "Gracz może więc odczuć go mocniej przy własnych przegranych". FAKTY mówi tylko, że efekt może dotyczyć też gracza, jeśli nie jest asymetryczny. Nie podaje kierunku "mocniej".
- Przesadna pewność:
  - "Poprawka... jest gotowa i sprawdzona". FAKTY wskazuje otwartą kwestię kroków po ciosie (Q64).
  - Cel mówi, że piechur ma "zawsze" dobijać. Poprawka tego nie gwarantuje.
  - Rekomendacja pisze "prawdopodobnie własnych armii gracza". FAKTY podaje warunek "jeśli efekt nie jest asymetryczny" i oznacza go jako nie zmierzony.
- Otwarty skutek uboczny (kroki po ciosie rosną na jednym ziarnie, na pięciu nierozstrzygnięte) jest w treści tylko jako "dodatkowy pomiar". Nie podano, co dokładnie jest niepewne.
- Mocna strona: jest wprost sformułowane pytanie i konkretne liczby (37→4, las, wzgórza, 13,1→10,5).

**PROJEKT 2**
- Brak jawnego zdania pytania. Jest tylko "Cel", więc nie wiadomo, o co dokładnie właściciel decyduje.
- Rekomendacja stwierdza kategorycznie "także po stronie gracza przy przegranej". FAKTY mówi, że tego nie zmierzono, a w treści jest to ukryte tylko w Szczegółach. Przesadna pewność.
- "w pomiarze na 8 powtórzeniach tej samej bitwy" jest mylące. FAKTY podaje osiem różnych ziaren, a źródło niedeterminizmu nie jest zbadane. Brakuje też liczby 5 z 8 → 2 z 8 w treści opcji, choć jest w Szczegółach.
- Argumenty są słabe i powtarzalne:
  - "Bitwy są krótsze" występuje dwa razy jako Za. FAKTY traktuje to jako skutek, nie zaletę.
  - W wariancie B, Przeciw, dwa punkty mówią to samo.
- Konkretne liczby skutku dla gracza (37→4, las 68→2, wzgórza 65→2) są tylko w Szczegółach, a nie w opisie tego, co zobaczy gracz.
- Mocne strony: brak zakazanych odnośników w treści i brak wymyślonych faktów, nawet w Szczegółach (liczby zgadzają się z FAKTY).

Zwyciezca: SYNTEZA

Podstawa to projekt 2 (czystość faktów, brak odnośników w treści). Dochodzą jawne zdanie pytania i konkretne liczby z projektu 1. Usunięto wymyślone twierdzenia i odnośniki wewnętrzne. Brak pomiaru jest oznaczony w treści.

## Pytanie finalne

# R-WEB-BATTLE-ROUTED-PURSUIT-NEVERROUT-DECISION-Q67

**Sytuacja:** W bitwie, gdy jedna strona wygrywa, pokonani żołnierze uciekają z pola. Zwykły wojownik piechoty, który wygrywa, często przestaje gonić rozbitego wroga i stoi w miejscu. Dzieje się tak, gdy pole jego pierwszego kroku zajmuje własny żołnierz. Uciekający odchodzi wtedy z pola, mimo że zwycięzca wygrał. Zasada, że uciekający przesuwa się najwyżej o połowę swojego ruchu, działa poprawnie: zwykły wojownik ucieka najwyżej 2 pola na turę, łucznik 1, konnica 3. Właściciel zgłosił 4 grudnia, że niektórzy uciekający wydają się szybsi od wygrywającego atakującego. Poprawka, która przywraca pościg piechoty, jest gotowa. Działa tylko w bitwach prowadzonych automatycznie. Rozkazy wydawane ręcznie przez gracza się nie zmieniają.

**Cel:** Rozstrzygnąć, czy w bitwach automatycznych zwycięska piechota ma gonić i dobijać rozbite wojska wroga, czy uciekający mają mieć większą szansę dotrzeć do krawędzi pola.

**Dlaczego teraz:** Poprawka jest przygotowana, a jej wejście do gry zależy od tej decyzji. Ma skutek uboczny dla przebiegu bitew, więc nie powinna trafić do gry bez zgody właściciela.

**Pytanie:** Czy po wygranej bitwie zwycięska piechota ma gonić i dobijać uciekających wrogów, nawet jeśli uciekające armie będą częściej ginąć w całości, zanim dotrą do krawędzi pola?

### A (Rekomendowane): Zwycięzca goni i dobija uciekających
- **Co zobaczy gracz:** Wygrywający zwykły wojownik rusza za uciekającym wrogiem zamiast stać. W zmierzonych bitwach przypadki, gdy zwycięzca stoi przy żywym uciekającym, spadły z 37 do 4. W lesie spadły z 68 do 2, a na wzgórzach z 65 do 2. Uciekająca armia częściej ginie w całości przed krawędzią pola. W tej samej bitwie powtórzonej osiem razy część uciekających docierała do krawędzi w 5 z 8 powtórzeń bez poprawki i w 2 z 8 z poprawką. Bitwy są krótsze: średnio 10,5 tury zamiast 13,1.
- **Za:**
  - Zgadza się ze zgłoszeniem właściciela i z zasadą pościgu, którą gra deklaruje: wygrywający ma gonić uciekających.
  - Zwycięzca znacznie rzadziej stoi bezczynnie przy uciekającym wrogu (liczby wyżej).
  - Zasada połowy ruchu uciekających zostaje bez zmian, a rozkazy ręczne gracza też.
- **Przeciw:**
  - Uciekająca armia częściej ginie w całości, więc po przegranej ocala się mniej oddziałów.
  - Nie zmierzono, czy skutek jest taki sam dla armii gracza i dla przeciwnika. Jeśli nie ma różnicy, gracz odczuje go także przy własnych przegranych.
  - Jedna niewyjaśniona sprawa: po ciosie jednostki robią więcej kroków. Na jednym ustawieniu bitwy wzrost wyniósł od 199 do 283. Na pięciu ustawieniach nie rozstrzygnięto, czy to przypadek.
- **Konsekwencja implementacyjna:** Poprawka zostaje w automatycznym planowaniu ruchów na początku tury: zwycięski piechur liczy ruch od nowa, gdy jego pierwszy krok zajmuje własny żołnierz, a cel jest rozbity. Nie piszemy nowych części gry.
- **Konsekwencja testowa:** Jedną bitwę kontrolną, w której część armii trzyma pozycję, a reszta ucieka, trzeba przepisać. Po poprawce wszyscy 10 przegrywających ginie i żaden nie dociera do krawędzi. Przed wdrożeniem potrzebny jest dodatkowy pomiar liczby kroków po ciosie na większej liczbie ustawień bitwy. Jego wyniku jeszcze nie znamy.

### B: Cofnąć poprawkę, uciekający częściej się ratują
- **Co zobaczy gracz:** Zwycięski piechur, którego pierwszy krok zajmuje własny żołnierz, nadal może stać, gdy wróg odchodzi. Zgłoszony błąd wraca. Część uciekających armii dociera do krawędzi pola, jak dziś. Bitwy mają dotychczasowy przebieg: w zmierzonym przykładzie średnio 13,1 tury.
- **Za:**
  - Uciekające armie częściej się ratują: w zmierzonym przykładzie część uciekających docierała do krawędzi w 5 z 8 powtórzeń, a nie w 2 z 8.
  - Przebieg bitew pozostaje taki, jaki gra ma dziś, bez zmiany ich długości.
  - Nie trzeba niczego przepisywać ani dodatkowo mierzyć przed wdrożeniem.
- **Przeciw:**
  - Wraca błąd zgłoszony przez właściciela: wygrywający piechur potrafi nie dobić rozbitego wroga. W zmierzonych bitwach takich przypadków było 37, w lesie 68, na wzgórzach 65, a z poprawką odpowiednio 4, 2 i 2.
  - Zasada pościgu, którą gra deklaruje, nie działa w tych sytuacjach.
- **Konsekwencja implementacyjna:** Poprawka zostaje usunięta z automatycznego planowania ruchów na początku tury. Piechota wraca do poprzedniego zachowania. Reszta gry bez zmian.
- **Konsekwencja testowa:** Obecne sprawdzenia pozostają bez zmian i przechodzą. Bitwa kontrolna z ucieczką części armii nie wymaga przepisania. Dodatkowy pomiar nie jest potrzebny.

**Rekomendacja:** A. Odpowiada zgłoszeniu właściciela i zasadzie pościgu, którą gra deklaruje. Zasada połowy ruchu uciekających zostaje bez zmian. Koszt to częstsza zagłada uciekających armii. Nie zmierzono, czy dotyczy ona armii gracza i przeciwnika tak samo. Przed wdrożeniem trzeba też wykonać dodatkowy pomiar kroków po ciosie. Pomiary dotyczą wyłącznie zbadanego zakresu bitew i nie dowodzą, że skutek jest taki sam w każdej bitwie.

**Szczegóły:** Zmiana w pliku battleScene.ts, funkcja początku fazy tury w trybie AUTO. Źródło: runs/R-WEB-BATTLE-FLEE-SPEED-VS-PURSUER-REGULAR-UNIT-Q1 (refs/keep/FLEEPURSUER-r3-op 0434976400a45645ee5148a68e7fd2554f5351df; FLEEPURSUER-r4-op e0f4d99c7b2f3681e3ca29441164c12ca3377c78; FLEEPURSUER-r4-cand 9ac30fe4c7df2675e03a7f0bfe575a3ed09bea69; FC r4 6d60e06a4dc074a67bac825adae5a9901c558df2). Plany "stój" zwycięzcy przy żywym uciekającym: 37→4, 68→2 (las), 65→2 (wzgórza), 61→2, 44→1; w teście 6 takich planów na 15 bitew z poprawką wobec około 180–194 bez poprawki. Osiem powtórzeń to ziarna 1–8. Ten sam test z ziarnem 2: wszyscy 10 przegranych ginie, 3 z 3 przebiegów bez zmian. Kroki po ciosie (temat Q64): 199→283 na jednym ziarnie, łącznie kroków +11,5%, na pięciu ziarnach nierozstrzygnięte. Zawracanie 9,1%→8,7%, kroki boczne 6,0%→7,2%. Nie zmierzono: czy efekt jest taki sam dla armii gracza i przeciwnika, minimalny ruch 1 pola przy zerowym zapasie, widoczna szybkość uciekinierów na ekranie, źródło niedeterminizmu bitwy tego samego ziarna.