## Naruszenia

**PROJEKT 1**
- Wariant nie jest pierwszy i nie ma dopisku "(Rekomendowane)" w nagłówku. Warianty idą A, B, C, a "(Rekomendowane)" pojawia się tylko w końcowej rekomendacji.
- W treści pytania i wariantów jest numer decyzji ("Q96, wariant C"). To odnośnik techniczny, który powinien trafić do linii "Szczegóły:".
- Rekomendacja podaje żargon pomiarowy: "obciążenie 7,5–9,4 na 4 rdzeniach, rozrzut do ±30%". Takie liczby należą do "Szczegóły:". W treści wystarczy "czasu generowania nie zmierzono".
- Wymyślone lub niepoparte faktami twierdzenia:
  - Wariant A, Za: "słabszy komputer dostaje lżejszy świat, więc generowanie mapy może być krótsze". FAKTY nie mówią nic o czasie przy lżejszym świecie.
  - Wariant A, Przeciw: "gracz nie wie, że wybór wpływa na mapę, i może być zaskoczony".
  - Wariant A: "porównywać mapy ze znajomymi".
  - Wariant A: "mniej szczegółów w terenie i mniej dekoracji". FAKTY mówią tylko "inny, uboższy świat".
  - Wariant B: szczegółowość "decyduje o ilości terenu i dekoracji". FAKTY mówią tylko "dla wyglądu mapy".
  - Wariant A: "zmienia się zapis ustawień i odtwarzanie uszkodzonego zapisu".
  - Wariant A: "wymagany nowy test dla każdego poziomu".
- Opis dzisiejszej grafiki pomija szczegóły z FAKTY, np. tryb uproszczony.
- Meta-uwagi o procesie na końcu: "Nie zmieniano plików w repo, nie uruchamiano zadań" oraz "Źródła". Reguły tego zabraniają.
- Wariant C: wzmianka o "rejestrze decyzji" to mechanizm procesu, nie skutek dla gry.
- Pytanie nie twierdzi, że problem właściciela został odtworzony. Pod tym względem jest zgodne z faktami.

**PROJEKT 2**
- Brak jawnie sformułowanego pytania. Jest "Cel: ustalić...", ale nie ma zdania pytającego z wyborem.
- Wymyślone lub niepoparte faktami twierdzenia:
  - Wariant B, Za, i wariant A, Przeciw: "mapami można się dzielić" / "trudniej się dzielić". FAKTY nie mówią o dzieleniu się mapami.
  - Wariant C: "cofnięcie zmian, które przygotowano pod decyzję" i "sprawdzenia wracają do stanu obecnego". Z FAKTY nie wynika, że jakiekolwiek zmiany już przygotowano.
  - Wariant A: "kreator, zapis i grafika zostają bez zmian poza tym jednym powiązaniem". Nie ma tego w FAKTY.
  - Wariant B, Przeciw nr 2: "nie wiadomo, czy gracze będą korzystać" nie jest wadą wariantu, tylko brakiem danych. Prawdziwa wada, której brakuje: sama jakość grafiki nadal nie zmienia świata.
- Słowo "generator" to nazwa mechanizmu, nie skutek dla gry.
- W "Czego nie wiemy" jest "o ile różniłby się świat przy niskiej jakości". To prawdziwe, ale FAKTY tego nie wymieniają jako niezmierzone.
- Zalety: kolejność B, A, C i dopisek "(Rekomendowane)" są poprawne. Jest brak numeru decyzji, a sekcja "Co się nie zmieni" jest zgodna z FAKTY. Nie ma szacunków czasu pracy ani twierdzenia o odtworzeniu problemu właściciela.

Zwyciezca: 2 (z poprawkami: jawne pytanie, usunięte wymyślone twierdzenia o dzieleniu się mapami i o "przygotowanych zmianach", dodana prawdziwa wada wariantu B)

## Pytanie finalne

# R-WEB-MAP-QUALITY-SCOPE-DECISION-Q101: czy wybór jakości mapy ma zmieniać świat gry?

**Pytanie:** Jak ma działać wybór jakości mapy: czy ma sterować tylko wyglądem grafiki, czy także tym, jaki świat dostaje gracz?

**Sytuacja.** Dziś w kreatorze nowej gry jest jedno ustawienie jakości mapy (niska, średnia, wysoka). Steruje ono wyłącznie wyglądem: cieniami, wygładzaniem, szczegółowością dekoracji i uproszczonym trybem wyświetlania. Świat jest taki sam przy każdej jakości. Gracz ze słabszym komputerem wybiera "niską" dla płynności i dostaje przy tym ten sam świat co wszyscy. Zdecydowałeś już wcześniej, że jakość mapy ma zmieniać sam świat. Ta decyzja nie jest jeszcze wykonana.

**Cel.** Ustalić, co dokładnie ma zmieniać wybór jakości: tylko wygląd, czy także świat.

**Dlaczego teraz.** Zmiana dotyka świata, więc kreator i zapisy trzeba przygotować przed wdrożeniem.

**Co się nie zmieni w żadnym wariancie.** Stare zapisy zostają takie, jakie są, bo zawierają gotową mapę. Wyjątkiem jest uszkodzony zapis mapy, który odtworzy świat od nowa. Zapis bez ustawionej jakości wczytuje się jako "średnia".

**Czego nie wiemy.** Nie zmierzono, czy gracze wybierają jakość ze względu na płynność, czy na wygląd. Nie zmierzono też czasu generowania mapy bez obciążenia komputera. Dotychczasowe pomiary robiono przy mocno obciążonym komputerze, więc nie porównujemy wariantów pod względem czasu.

---

### B. Osobne ustawienie "Szczegółowość świata" (Rekomendowane)

**Co zobaczy gracz.** W kreatorze pojawia się jedna nowa pozycja: "Szczegółowość świata" (niska, średnia, wysoka), domyślnie średnia, czyli tak jak dziś. Jakość grafiki działa jak dotąd i nie zmienia świata. Gracz może obniżyć grafikę dla płynności i zostawić szczegółowość świata wysoką, albo odwrotnie. Ten sam numer mapy i ta sama szczegółowość świata dają ten sam świat, niezależnie od ustawień grafiki.

**Za:**
- Gracz ze słabszym komputerem może obniżyć grafikę i nie traci przy tym bogactwa świata.
- Wygląd świata i płynność działania są dwoma osobnymi wyborami, więc gracz wybiera grafikę dla wydajności, a szczegółowość świata dla wyglądu mapy.

**Przeciw:**
- Kreator ma jedną pozycję więcej, a gracz musi zrozumieć różnicę między dwoma ustawieniami.
- Sama jakość grafiki nadal nie zmienia świata. Świat zmienia dopiero nowa pozycja, więc wcześniejsza decyzja nie jest wykonana dosłownie.

**Konsekwencja implementacyjna.** Dodać nowe ustawienie w kreatorze i w zapisie ustawień. Tworzenie świata ma czytać szczegółowość świata, a nie jakość grafiki. Grafika dalej steruje wyłącznie wyglądem. Zapis bez nowego ustawienia wczytuje się jako "średnia". Nie zmierzono, ile pracy to wymaga.

**Konsekwencja testowa.** Nowe sprawdzenia kreatora i zapisu ustawień. Sprawdzenie, że świat zależy od numeru mapy i szczegółowości świata, a nie od jakości grafiki. Sprawdzenie, że stare zapisy się nie zmieniają. Dokładna lista testów zostanie ustalona w planie tematu.

---

### A. Jedno ustawienie jakości steruje i grafiką, i światem

**Co zobaczy gracz.** Kreator wygląda jak dziś, ale jedno ustawienie jakości zmienia także świat. Przy niskiej jakości świat jest uboższy, przy wysokiej bogatszy. Ten sam numer mapy da różne światy przy różnej jakości.

**Za:**
- Wdrożenie najprostsze, bez nowej pozycji w kreatorze.
- Wykonuje wcześniejszą decyzję wprost: jakość mapy zmienia świat.

**Przeciw:**
- Słabszy komputer z niską jakością dostaje uboższy świat, więc wybór dla płynności kosztuje gracza część gry.
- Ten sam numer mapy daje różne światy przy różnej jakości.

**Konsekwencja implementacyjna.** Tworzenie świata ma czytać ustawienie jakości. Nowych pozycji w kreatorze nie ma. Nie zmierzono, ile pracy to wymaga.

**Konsekwencja testowa.** Sprawdzenia "świat jest taki sam przy każdej jakości" trzeba zmienić na "świat zależy od jakości". Dochodzą sprawdzenia dla każdej z trzech wartości.

---

### C. Wrócić do stanu dzisiejszego

**Co zobaczy gracz.** Nic się nie zmienia. Jakość steruje tylko grafiką, a świat jest taki sam przy każdym ustawieniu.

**Za:**
- Brak zmian w grze i brak ryzyka dla zapisów.
- Kreator zostaje bez zmian, gracz nie uczy się nowych ustawień.

**Przeciw:**
- Wcześniejsza decyzja o zmianie świata przez jakość nie zostaje wykonana i trzeba ją formalnie odwołać.
- Jakość nadal nie ma wpływu na świat, więc ustawienie nie daje wyboru wyglądu mapy poza grafiką.

**Konsekwencja implementacyjna.** Brak zmian w grze. Trzeba tylko formalnie odwołać wcześniejszą decyzję.

**Konsekwencja testowa.** Bez zmian w testach gry.

---

### Rekomendacja

Rekomenduję **B**. Sedno sprawy to to, że wybór niskiej jakości dla płynności nie powinien jednocześnie zmieniać świata. Wariant B rozdziela te dwie sprawy. Grafikę można obniżyć bez zmiany mapy, a świat zależy tylko od numeru mapy i własnego ustawienia szczegółowości. Koszt to jedna dodatkowa pozycja w kreatorze i to, że sama jakość grafiki nadal świata nie zmienia. Zastrzeżenie: nie zmierzono, czy gracze wybierają jakość dla wydajności, czy dla wyglądu, więc nie wiadomo, jak często wariant A zaskakiwałby graczy.

**Szczegóły:** pełna nazwa dzisiejszego ustawienia w kreatorze to "Jakość renderu mapy 3D (GPU)". Wcześniejsza decyzja właściciela to Q96, wariant C. Źródło faktów: runs/R-WEB-MAP-QUALITY-CHANGES-WORLD-DETAIL-DENSITY-PLAN-Q1/FAKTY-Q101-jakosc-a-swiat.md. Pomiary czasu robiono przy obciążeniu 7,5–9,4 na 4 rdzeniach, rozrzut do ±30%.