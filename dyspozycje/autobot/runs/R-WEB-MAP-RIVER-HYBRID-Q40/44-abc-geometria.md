# Q40 po decyzji C — co zmienić, by pokryć wybrzeża ujściami?

## Sytuacja

Q40 łączy gęste ujścia z pełną hierarchią 1:4:16. Każda rzeka główna ma co najmniej cztery średnie, a każda średnia co najmniej cztery dopływy. Zatwierdzony wariant C dopuszcza samodzielne cieki długości 2–8 heksów na końcowych masach lądu od 8 do 56 heksów. Od 57 heksów do pokrycia brzegu kwalifikują się ujścia pełnych drzew. Maksymalna luka wynosi 7 heksów brzegu na każdej końcowej masie od 8 heksów. Ten limit obowiązuje we wszystkich poniższych wariantach.

## Cel pytania

Którą regułę można zmienić przy generowaniu nowych map, żeby domknąć limit 7: kształt lądu (A), geometrię pełnych rzek (B) czy zakres krótkich ujść (C)? To dalsza decyzja po wcześniejszym wyborze C.

## Dlaczego teraz

- Mała bramka hierarchii i wyjątku przeszła 68/68, a osobny duży test hierarchii i małych ujść 27/27. Duża bramka odstępu ujść nadal jest czerwona na Continents 168×120, seed 42, i Pangea 168×120, seed 7. Na checkpointcie r4 najgorsza luka wyniosła odpowiednio 112 i 22, a na obu mapach przeszła kontrola długich ogonów wodnych.
- Na końcowej masie 83 z Continents s42, przy 34 heksach brzegu, diagnostyka wyczerpała 59 legalnych punktów ujścia i 22 955 legalnych prefiksów. Przy badanych regułach kroków najdłuższa trasa główna miała 19 heksów przy minimum 25. To wykazana blokada pierwszego poziomu drzewa dla tej maski i tych reguł. Wynik nie wyznacza granicy dla innych mas ani wykonalności kompletnego drzewa po zmianie reguł.
- Na masie 145 sprawdzono 133 kandydatów ujścia. Bieżące wyszukiwanie znalazło dwie legalne trasy główne długości 25 i nie dobudowało żadnej średniej. Samo eksperymentalne minimum 12 nie dało pełnego drzewa. Na masie 265 prototyp wyczerpał budżet 2048 rozszerzeń z wynikiem 0 pełnych drzew. Oba wyniki pokazują ograniczenia badanych prób. Wykonalność pełnych drzew i wspólnego pokrycia na tych masach pozostaje otwarta.

## A — Dopasować kształt lądu do pełnych rzek

Na końcowych masach od 57 heksów planować zestaw ujść oraz rezerwować korytarze dla pełnych drzew. Jeżeli obecna geometria blokuje pokrycie, dopuścić ograniczoną korektę lądu w obrębie reguł presetu. Zachować obowiązujące długości, separację, hierarchię i wyjątek 8–56.

**Za**

- Zachowuje długość i przestrzenny układ dużych systemów rzecznych przewidzianych w obecnym projekcie.
- Pozwala skoordynować obrys, ujścia i miejsce na wszystkie poziomy drzewa przed zatwierdzeniem mapy.

**Przeciw**

- Może zmienić brzeg, cieśniny i położenie startów dla tego samego ziarna. Chronione obrysy ograniczają możliwe korekty.
- Obejmuje również generator lądu i zwiększa koszt weryfikacji biomów, zasobów, proporcji lądu i wody oraz czasu generacji.

**Wdrożenie i testy.** Stosować deterministyczne planowanie i ograniczoną korektę w końcowym etapie generowania lądu. Po każdej korekcie ponownie wyznaczyć masy oraz zakres wyjątku. Na masie 83 i pozostałych czerwonych masach pokazać jednocześnie poprawną geografię, pełne drzewa i lukę najwyżej 7. Sprawdzić chronione obrysy, rozkłady mapy i miejsca startowe.

## B — Dopasować przebieg pełnych rzek do kształtu lądu

Zachować końcowy ląd, pełne 1:4:16 od 57 heksów i wyjątek 8–56. Planować wspólnie alternatywne drzewa i ujścia dla całej masy. Najpierw próbować obecnych reguł, następnie na masach o kwalifikującej się geometrii dopuścić zatwierdzone klasy zwartego przebiegu, obejmujące długości wszystkich poziomów i rozstaw gałęzi. Ujścia do morza, sąsiadujące kroki, brak pętli i wspólnych krawędzi oraz kompletność per rodzic pozostają twardymi warunkami.

**Za**

- Zachowuje zarazem hierarchię i docelową gęstość ujść przy tym samym obrysie lądu.
- Obejmuje trzy wykazane etapy problemu: znalezienie głównej rzeki, umieszczenie wszystkich gałęzi i pokrycie brzegu wspólnym zestawem drzew.

**Przeciw**

- Krótsze i gęściej ułożone rzeki mogą wyglądać tłoczno i utrudniać odróżnienie poziomów.
- Wymaga koordynacji alternatywnych tras przy ograniczonym koszcie wyszukiwania. Nawet przy dostosowanej geometrii wspólny zestaw pełnych drzew może się nie zmieścić.

**Wdrożenie i testy.** Określić mierzalne kryteria kwalifikacji z końcowej maski i brzegu oraz jawne parametry na każdym poziomie. Parametry dobrać na próbach i zweryfikować poza mapami użytymi do doboru. Zatwierdzać kompletne drzewa bez sierot, a całą masę oceniać przez wynik pokrycia. Na masach 83, 145 i 265 osobno mierzyć trasę główną, kompletność drzewa oraz najlepszą uzyskaną lukę przy wspólnym rozmieszczeniu. Sprawdzić wygląd, rozkład długości i zagęszczenia. Brak wyniku przy limicie pracy liczy się jako niezaliczona próba, bez automatycznego uruchamiania krótkich ujść na masach od 57.

## C — Dopuścić dodatkowe krótkie ujścia na kwalifikujących się masach od 57

Na masach 8–56 stosować zatwierdzony wyjątek. Na większej masie zaplanować zestaw pełnych drzew według obecnych parametrów z priorytetem pokrycia brzegu. Tam, gdzie kwalifikująca się geometria i uzyskany układ pozostawiają luki, dopełnić je najmniejszym znalezionym zestawem legalnych krótkich ujść długości 2–8 heksów. Każda rzeka sklasyfikowana jako główna dalej spełnia 1:4:16. Nowe upoważnienie może oznaczać, że kwalifikująca się masa od 57 ma wyłącznie krótkie ujścia.

**Za**

- Zachowuje geografię oraz obecne parametry i wygląd pełnych systemów.
- Pozwala uzupełnić luki zarówno na ciasnej masie bez głównej rzeki, jak i wzdłuż brzegu, na którym powstały już pełne drzewa.

**Przeciw**

- Poszerza wyjątek produktowy i może zmniejszyć udział rozbudowanych systemów na większych masach.
- Słaby wybór pełnych drzew może zawyżyć zastosowanie wyjątku, a kratka lądu i legalność cieku mogą nadal zablokować potrzebne krótkie ujście.

**Wdrożenie i testy.** Zdefiniować jawne kryterium zakresu wyjątku i legalności dopełnienia. Osobno raportować wyczerpanie budżetu, wykazaną blokadę i faktyczne użycie wyjątku. Wyczerpanie budżetu samodzielnie nie kwalifikuje masy. Testować masę 83, dopełnienie obok pełnych drzew oraz ujemny przypadek z wykonalnym pełnym pokryciem. Sprawdzić, czy każdy krótki ciek pozostaje na jednej masie i osiąga morze. Raportować udział krótkich ujść i masy bez pełnych drzew.

## Rekomendacja

**Wg profilu: typowana B, bo §3.2 wskazuje na pełny, systematyczny zakres produktu.** Zarówno A, jak i B utrzymują hierarchię i pokrycie, więc sam profil nie rozstrzyga między nimi. B ma przewagę w tym przypadku, bo odpowiada na zdiagnozowane ograniczenia kilku poziomów drzewa w jednej zmianie geometrii rzek i zachowuje końcowy ląd. C utrzymuje wymaganie ujść, ale dopuszcza utratę pełnych systemów na części większych mas. B jest rekomendacją do sprawdzenia. Jej przyjęcie wymaga wyboru właściciela, a powodzenie zależy od wyników bramek.

## Wspólne kryteria akceptacji

- Najpierw odtworzyć Continents s42 i Pangea s7, następnie sprawdzić istniejącą macierz typów, rozmiarów, seedów i gęstości. Raportować najgorszą lukę dla każdej końcowej masy od 8 heksów oraz zachować limit 7 i pozostałe bramki pokrycia i ogonów wodnych.
- Sprawdzić hierarchię dla każdego rodzica, topologię i przypadki 7, 8, 56, 57, 59 i 60 zgodnie z kontraktem wybranej opcji. Zaliczyć bramkę wyłącznie po zmierzeniu rzeczywistego pokrycia. Rozróżnić blokadę wykazaną w określonym modelu od niepowodzenia wyszukiwania.
- Porównać deterministyczność, czasy generacji w powtórzonych pomiarach w ekskluzywnym slocie oraz wpływ wizualny. Zachować odizolowaną gałąź do czasu niezależnej akceptacji Evaluatora, Final Control i zweryfikowanej ROBOCZEJ.

## Podstawa syntezy

Projekt 2 trafniej stosuje §3.2, bo jego B obejmuje systematycznie geometrię wszystkich poziomów. Projekt 1 wnosi warunkowe stosowanie zmiany i zatwierdzanie wyłącznie kompletnych drzew, a w C ogranicza ryzyko wynikające z utożsamienia wyczerpania budżetu z niemożliwością. Przyjęto syntezę obu. Dane z checkpointu pochodzą z raportów 00, 11 i 13 w commicie `e2814637`. Wyliczenie 22 955 prefiksów i próbę minimum 12 podano w nowszej diagnostyce przekazanej do turnieju. Zasady oceny określają `PROFIL-DECYZYJNY-MACIEJ.md` §3.2 oraz `R-PROC-AUTOBOT-ABC-TURNIEJ.md`.
