## Naruszenia

**PROJEKT 1**
- Zmyślone twierdzenie w C: "jednostki szybciej docierają do kolejnych wrogów" nie ma oparcia w FAKTY (nie zmierzono). Naruszenie.
- Retoryka spoza faktów w "Dlaczego teraz": "każdy kolejny tydzień gry z tym zachowaniem to dalsze dziwne bitwy". Naruszenie.
- W A zawrócenia (11 na 100 → 3 na 100) są nazwane "bieganiem na boki po ciosie, które prawie znika". FAKTY liczą ogół zawróceń (z 31 zawróceń piechoty 13 pochodzi z reguły, 18 z planu marszu) i konnica zostaje bez zmiany. Lekka przesada pewności.
- Sytuacja stwierdza jako fakt, że gracz widzi bieganie na boki jako skutek tej reguły. Wygląd w przeglądarce nie był oceniany, a odtworzenia zgłoszenia FAKTY nie twierdzą. Lekkie.
- Dopisek "trzeba dodać pomiar bocznych ruchów" w konsekwencji testowej A i słowo "bramka" w B to drobne dopiski spoza FAKTY i żargon. Meta-linia "dla orkiestratora, nie do czytania w pytaniu" to meta-uwaga.
- Poza tym zgodne z faktami: liczby 79–88%, 13–56%, 17→18 i 28→26, 17→33, 14,6% są poprawne. Brak szacunków czasu pracy. Konsekwencje implementacyjne i testowe są pełne. Konnica jest uczciwie wymieniona jako przeciw.

**PROJEKT 2**
- Błąd kierunku liczby: "bitwa wzorcowa 17 zamiast 18 tur". W FAKTY jest 17 → 18 (bitwa po zmianie jest dłuższa), więc tekst odwraca fakt. Dodatkowo "o kilka tur" przesadza (FAKTY: 1–2 tury) i pomija 28 → 26. Naruszenie zgodności z faktami.
- "Obecna zasada z 15 listopada jest jego przyczyną": twierdzenie o przyczynie wprost. FAKTY: tylko 13 z 31 zawróceń pochodzi z tej reguły, 18 z planu marszu, a wygląd nie był oceniany. Przesadna pewność, naruszenie.
- A, Za: "znika bieganie na boki po ciosie, które zgłosił gracz". Przesada: w konnicy zostaje ok. 8 na 100, a wpływu na wygląd w grze nie zmierzono. Konnica nie jest wymieniona jako przeciw.
- B, Za: "zmniejsza bieganie po ciosie". FAKTY mierzą spadek kroków po ciosie (13–56%), nie zawróceń. Twierdzenie niezmierzone.
- Zamiast "Konsekwencji implementacyjnej" jest zdawkowa "Konsekwencja w grze" bez wskazania, które części gry się zmieniają (wymóg struktury niespełniony).
- Dodatkowa sekcja "Co zmierzono" nie jest w wymaganej strukturze i miesza fakty z oceną. Plus: uczciwie podaje 13 z 31 zawróceń i zastrzeżenie o jednej rozgrywce.

Zwyciezca: SYNTEZA (baza: Projekt 1, z poprawkami: bez zmyślonych skutków i retoryki, z wyraźnym zastrzeżeniem, że zawrócenia mają też drugie źródło i że pomiar dotyczy jednej rozgrywki)

## Pytanie finalne

### Pytanie do właściciela: R-WEB-BATTLE-AFTER-STRIKE-MOVE-DECISION-Q64

**Sytuacja:** W bitwie jednostka, która zadała cios i ma jeszcze zapas ruchu, idzie dalej w stronę kolejnego wroga (zasada z 15 listopada). Zgłosiłeś 4 grudnia, że jednostki w bitwie biegają na boki zamiast atakować do przodu. Pomiar pokazał, że po ciosie około 8 na 10 takich kroków oddala jednostkę od wroga, którego właśnie uderzyła. Taka jednostka może więc cofnąć się albo przesunąć o pole w bok, a w następnej turze wrócić. Takie kroki to około 15 na 100 kroków zwykłych jednostek. To jedna z przyczyn takiego zawracania, ale nie jedyna: z 31 zawróceń zwykłej piechoty 13 pochodzi z tej zasady, a 18 z innego źródła (realizacji planu marszu na następną turę). Jak to wygląda w przeglądarce, nie oceniano.

**Cel:** Ustalić, co jednostka ma robić po zadaniu ciosu, gdy wciąż ma ruch.

**Dlaczego teraz:** Zgłosiłeś to jako regres po ostatnich zmianach. Zasada z 15 listopada jest jedyną zmianą zachowania jednostek w kontakcie w tym okresie, więc to od niej zależy, czy temat naprawiać.

**Warianty:**

**A (Rekomendowane): Po ciosie jednostka stoi i walczy dalej. Reszta ruchu przepada.**
- Co zobaczy gracz: linia po ciosie zostaje na miejscu, nie cofa się i nie przesuwa w bok. Zawracanie w bitwie wzorcowej spada z około 11 na 100 do około 3 na 100, w starciu Rzymian z Grekami z około 7 na 100 do około 1 na 100. W starciu z konnicą nie zmienia się (około 8 na 100).
- Za: w dwóch z trzech zmierzonych bitew zawracanie wyraźnie maleje, a kroków po ciosie nie ma wcale.
- Za: w zmierzonych przypadkach zwycięzca się nie zmienił.
- Przeciw: częściowo cofa decyzję z 15 listopada. Jednostka, która zabije wroga, nie pójdzie już od razu do następnego, a reszta jej ruchu przepada.
- Przeciw: w starciu z konnicą zawracanie zostaje, więc to nie rozwiązuje wszystkich przypadków. Zmienia się też długość bitew: bitwa wzorcowa trwa 18 tur zamiast 17, a starcie Rzymian z Grekami 26 zamiast 28.
- Konsekwencja implementacyjna: w logice ruchu w bitwie trzeba usunąć dalszy ruch jednostki po ciosie. Zmienia się zachowanie jednostek sterowanych przez grę (strona przeciwnika) i własnych jednostek bez rozkazu. Jednostki z rozkazem gracza w pomiarze takich kroków nie wykonywały. Rozkaz "idź" dla jednostek w kontakcie nie został zmierzony.
- Konsekwencja testowa: testy bitew, które dziś oczekują ruchu po ciosie ku następnemu wrogowi, trzeba przepisać, a oczekiwaną długość bitew zaktualizować. Pomiar zawróceń w bitwach da wtedy inne wyniki niż dziś. Wyniki bitew na wielu losowych rozgrywkach nie są zmierzone.

**B: Po ciosie jednostka idzie dalej tylko wtedy, gdy uderzony wróg padł albo się załamał.**
- Co zobaczy gracz: po zabiciu lub załamaniu wroga jednostka rusza do następnego; po ciosie, który nie rozstrzygnął pojedynku, stoi i walczy. Kroków po ciosie jest o 13–56% mniej niż dziś.
- Za: zachowuje ideę z 15 listopada, że po zabiciu wroga jednostka idzie dalej.
- Za: kroki po ciosie maleją o 13–56% w zmierzonych przypadkach, a po wygranym pojedynku linia nadal prze do przodu.
- Przeciw: wpływ na wyniki bitew nie jest zmierzony. Na jednej losowej rozgrywce zwyciężyła inna strona, a bitwa trwała 33 tury zamiast 17. To nie dowód, że wariant jest zły, ale też nie dowód, że jest dobry.
- Przeciw: nie zmierzono, czy zawracanie faktycznie spada. Zmierzono tylko mniejszą liczbę kroków po ciosie.
- Konsekwencja implementacyjna: do logiki ruchu po ciosie trzeba dodać warunek "uderzony wróg padł lub się załamał". Przed wdrożeniem potrzebny jest pomiar na wielu losowych rozgrywkach.
- Konsekwencja testowa: testy ruchu po ciosie i oczekiwane wyniki bitew (zwycięzca, długość) trzeba zaktualizować. Potrzebna jest osobna kontrola na wielu rozgrywkach.

**C: Zostawić jak jest (zasada z 15 listopada).**
- Co zobaczy gracz: po ciosie jednostka dalej przesuwa się ku następnemu wrogowi, także gdy wróg przed nią wciąż stoi. Dotyczy to około 15 na 100 kroków zwykłych jednostek.
- Za: bez zmian w kodzie, zgodne z Twoją decyzją z 15 listopada.
- Za: zachowanie pozostaje takie samo, więc wyniki bitew się nie zmieniają.
- Przeciw: zawracanie po ciosie zostaje, a zgłoszony przez Ciebie problem nie jest zmniejszony.
- Przeciw: w zmierzonej bitwie wzorcowej około 8 na 10 kroków po ciosie oddalało jednostkę od wroga, którego uderzyła.
- Konsekwencja implementacyjna: brak zmian w kodzie.
- Konsekwencja testowa: brak zmian w testach. Temat zawracania zostaje otwarty (także to 18 z 31 zawróceń pochodzące z planu marszu, którego ta decyzja nie dotyka).

**Rekomendacja:** Wariant A. Jest to jedyny zmierzony wariant, który zeruje kroki po ciosie i zmniejsza zawracanie w dwóch z trzech zmierzonych bitew, bez zmiany zwycięzcy w zmierzonych przypadkach. Jego koszt to częściowe cofnięcie decyzji z 15 listopada, więc wybór należy do Ciebie. Wszystkie pomiary pochodzą z jednej losowej rozgrywki i nie obejmują innych rozgrywek ani bitew mały/duży/oblężenie/zasadzki (nie zmierzono). Jeśli ważniejsze jest zachowanie zasady "po zabiciu idź do następnego", wybierz B, ale wtedy trzeba najpierw zmierzyć jego wpływ na wyniki bitew na wielu rozgrywkach.

Szczegóły: temat R-WEB-BATTLE-AFTER-STRIKE-MOVE-DECISION-Q64; źródło faktów: dyspozycje/autobot/runs/R-WEB-BATTLE-AFTER-STRIKE-MOVE-DECISION-Q64/FAKTY.md; pomiar: runs/R-WEB-BATTLE-UNITS-SIDEWAYS-MOVEMENT-REGRESSION-Q1 (commity 5c3b68bde, c2c3b1ca9, 25b58e1751). Pomiar: jedna losowa rozgrywka z ustalonym losem, 56 jednostek, 17 tur. Nie zmierzono: inne rozgrywki, bitwy mały/duży/oblężenie/zasadzki, piechota walcząca w zwarciu jako atakująca, rozkaz gracza "idź" w kontakcie, wersje pośrednie, wygląd w przeglądarce. Czasu pracy nie szacowano, bo FAKTY.md go nie podaje.