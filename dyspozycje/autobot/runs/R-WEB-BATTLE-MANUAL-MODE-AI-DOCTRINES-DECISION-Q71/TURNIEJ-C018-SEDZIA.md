## Naruszenia

**PROJEKT 1**
- Zawiera meta-uwagi o procesie ("Uwagi projektanta", zamiana oznaczeń A/B, wzmianka o omyłkowym wywołaniu narzędzia środowiska). Zasady tego zakazują.
- Przesadna pewność, niepoparta FAKTY.md: "Wstępny pomiar wskazuje, że w trybie ręcznym przeciwnik może być słabszy". Pomiar pokazuje tylko, że bitwy kończyły się wcześniej (rundy 8 i 10, wobec 11–13). To nie mówi nic o sile komputera, bo szybszy koniec mógłby równie dobrze znaczyć, że komputer jest silniejszy.
- Twierdzenie "Obecnie trudność zmienia się wraz ze sposobem sterowania, bez wyraźnej przyczyny" przedstawia zmianę trudności jako fakt. FAKTY.md podaje tylko, że zachowanie komputera jest inne i że nie ma jawnej decyzji właściciela. Trudności nie zmierzono.
- Nie podaje, że pomiar objął 2 próby i jeden scenariusz. Pisze tylko "prób było za mało".
- Po stronie plusów: nie twierdzi, że zgłoszony problem odtworzono, i nie szacuje czasu pracy. Etykiety wariantów są zgodne z kontekstem (A zostawić, B to samo zachowanie), ale jego A i B są zamienione względem kontekstu. Wariant "tak samo" jest tam A, a "zostawić" to B, co zaprzecza ustaleniu "A zostawić, B tak samo".
- Opis "Szczegóły" zawiera nazwę pliku i SHA. To dopuszczalne, bo stoi w osobnej linii.

**PROJEKT 2**
- Wymyślony fakt: "obecne uproszczenie wynika z przypadkowego skrótu w kodzie, a nie z decyzji". FAKTY.md mówi wyłącznie, że brak jawnej decyzji właściciela. Przyczyny w kodzie nie podano.
- Wymyślona szczegółowość implementacji: "prosta ścieżka zostaje tylko dla gracza albo zostaje usunięta dla komputera". FAKTY.md tego nie podaje, a doktryny są wyłączane dla obu stron.
- Rozszerza zakres pomiaru: "gracz w obronie, bez rozkazów". FAKTY.md podaje "bez rozkazów" tylko dla gracza atakującego.
- Wewnętrzna sprzeczność: plus wariantu A mówi, że bitwy ręczne są "łatwiejsze do przejścia", a minus mówi, że wyników zwycięstw nie mierzono. "Łatwiejsze" jest twierdzeniem niezmierzonym.
- Zawiera meta-linię "Szczegóły (dla orkiestratora, nie dla czytania przez właściciela)". Jest to uwaga o procesie, choć zamknięta w linii szczegółów.
- Zdanie "Czyli przeciwnik gra inaczej tylko dlatego, że gracz sam steruje swoimi jednostkami" brzmi wprost, ale jest zgodne z FAKTY.md.
- Plusy: poprawnie podaje 2 próby, jeden scenariusz i rundy 8 i 10 wobec 11–13, oznacza niezmierzone wprost i nie szacuje czasu pracy. Zachowuje oznaczenia z kontekstu (B tak samo, A zostawić) i stawia wariant rekomendowany pierwszy. Nie twierdzi, że zgłoszony problem odtworzono.

Zwyciezca: SYNTEZA

Za bazę wzięto Projekt 2. Jest lepiej zahedgowany i lepiej opisuje zakres pomiaru. Usunięto z niego wymyślone przyczyny ("przypadkowy skrót"), nieudokumentowaną szczegółowość implementacji i niezmierzone "łatwiejsze". Z Projektu 1 wzięto czytelniejszą strukturę. Dodano wprost to, czego nie zmierzono.

## Pytanie finalne

# Pytanie do właściciela: jak ma grać komputer w bitwie ręcznej

**ID tematu:** R-WEB-BATTLE-MANUAL-MODE-AI-DOCTRINES-DECISION-Q71

**Sytuacja w grze:** W bitwie automatycznej jednostki komputera korzystają ze swoich zachowań taktycznych, na przykład szturmu, ataku i obrony. Gdy włączysz w bitwie tryb ręczny, te zachowania są wyłączone dla obu stron. Jednostki komputera robią wtedy prostszą rzecz: jeden ruch i jeden cios na swoją kolejkę. Ten sam przeciwnik gra więc inaczej tylko dlatego, że sam sterujesz swoimi jednostkami. Nie ma jawnej decyzji o tym, czy tak ma być.

**Cel:** Ustalić, czy komputer w bitwie ręcznej ma grać tak samo jak w bitwie automatycznej, czy prościej.

**Dlaczego teraz:** Od tej decyzji zależy, czy bitwa ręczna walczy z tym samym przeciwnikiem co automatyczna. Wstępne sprawdzenie obejmowało tylko 2 próby, jeden scenariusz i grę w obronie. W trybie ręcznym bitwy kończyły się wcześniej, w rundach 8 i 10, a w automatycznym w rundach 11–13. Prób jest za mało na wniosek, więc o kierunku decyduje Twoje zdanie, jaki przeciwnik ma być w bitwach ręcznych.

**Wariant B (Rekomendowane): komputer gra tak samo w obu trybach**
- Co zobaczy gracz: w bitwie ręcznej wrogie jednostki szykują szturmy, ataki i obrony tak jak w bitwie automatycznej. To ten sam wróg, niezależnie od sposobu sterowania.
- Za:
  - Przeciwnik jest taki sam w obu trybach, więc nie wygląda na to, że wróg słabnie, gdy gracz przejmuje sterowanie.
  - Gracz nie zyskuje przewagi tylko z tego, że wybrał tryb ręczny.
- Przeciw:
  - Bitwy ręczne mogą być dłuższe lub trudniejsze. Nie zmierzono, o ile.
  - Zmieni się dotychczasowy przebieg bitew ręcznych, który gracze mogli już poznać.
- Konsekwencja implementacyjna: w zasadach bitwy komputer ma korzystać ze swoich zachowań taktycznych także w trybie ręcznym. Sterowanie gracza się nie zmienia. Zmiana dotyczy tylko bitew ręcznych, bez wpływu na ekonomię i mapę. Zakres pracy nie zmierzony.
- Konsekwencja testowa: testy opisujące obecną prostą ścieżkę komputera w trybie ręcznym trzeba przepisać. Trzeba dodać sprawdzenie, że komputer wybiera te same zachowania w obu trybach. Trzeba też porównać długość i wyniki bitew ręcznych przed zmianą i po niej.

**Wariant A: zostawić obecne zachowanie (komputer w bitwie ręcznej gra prościej)**
- Co zobaczy gracz: w bitwie ręcznej przeciwnik nie używa zachowań taktycznych i wykonuje prostsze ruchy. Bitwy ręczne mogą kończyć się szybciej niż automatyczne (wstępne sprawdzenie: rundy 8 i 10 wobec 11–13).
- Za:
  - Bitwy ręczne zostają takie, jakie są, bez zmiany ich przebiegu.
  - Nie trzeba niczego zmieniać w grze, więc nie pojawi się ryzyko nowych błędów w bitwach.
- Przeciw:
  - Ten sam przeciwnik zachowuje się inaczej zależnie od tego, czy sterujesz ręcznie. Może to wyglądać na niezamierzone osłabienie komputera.
  - Nie wiadomo, czy krótsze bitwy oznaczają słabszego przeciwnika, bo wyników zwycięstw nie mierzono.
- Konsekwencja implementacyjna: brak zmian w zachowaniu komputera. Trzeba jedynie świadomie uznać to uproszczenie za zamierzone.
- Konsekwencja testowa: obecne testy prostej ścieżki komputera pozostają aktualne i nie wymagają przepisywania. Wpływ na wyniki bitew nie zmierzony.

**Czego nie zmierzono:** wpływu wariantu B na długość i wyniki bitew ręcznych oraz gry w trybie ręcznym, gdy gracz steruje w pełni i aktywnie. Wstępne sprawdzenie dotyczyło jednego scenariusza z graczem w obronie. Gracz atakujący w trybie ręcznym bez rozkazów nie kończył bitwy.

**Rekomendacja:** Wariant B. Przeciwnik powinien grać tak samo niezależnie od tego, czy sterujesz ręcznie, bo nie ma decyzji, która uzasadniałaby różnicę. Ryzyko dłuższych lub trudniejszych bitew ręcznych jest realne, ale nie zmierzone. Wariant A pozostaje rozsądny, jeśli wolisz zachować dotychczasowy przebieg bitew ręcznych kosztem spójności przeciwnika.

Szczegóły: temat R-WEB-BATTLE-MANUAL-MODE-AI-DOCTRINES-DECISION-Q71; źródło: audyt R-WEB-BATTLE-PLAYER-VS-AI-RULE-SYMMETRY-AUDIT-Q1 (refs/keep/SIDESYM-r1-fc = de618fa90da2a3a9fc5efa58fa9009b93e6cef35), wiersz 4 tabeli (battleScene.ts ok. wiersza 6404).