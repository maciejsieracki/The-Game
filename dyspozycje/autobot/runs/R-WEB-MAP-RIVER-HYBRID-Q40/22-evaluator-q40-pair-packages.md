# Niezależna ocena pakowania par Q40

**Werdykt:** BLOCK dla wdrożenia i całej próbki 492 zachowanych tras.
**Zdalny SHA oceniany:** aa1757661a0483b18059bffc00f3765bf23fd1b8.
**Artefakt:** /dev/shm/q40-eval-bound/package-screen.cjs z bundle eksportów gra/src/map/gen-helpers.ts i TerenBazowy. Kod WIP bez zmian.

## Zakres raportu 21

Dla rozłącznych par raportu 21 pętla enumeruje wszystkie własne pakiety dla dokładnie 3 nowych pól średniego dopływu i czterech jednopolowych liści. Przy tym rozmiarze dwa wewnętrzne punkty średniego muszą dostać po jednym dopływie z każdej strony. Pętla wybiera kombinacje w uporządkowanym zbiorze grup kotwica/strona, więc zmiana kolejności wyboru pakietów nie odblokuje innych kombinacji. Pruning liczby grup i wolnych pól nie usuwa wykonalnych planów. Wyniki bez dotknięcia limitu są rozstrzygające w badanym modelu dla wskazanych par, przy konkretnych długościach i rozstawie, bez uogólniania na inne trasy.

Walidator validateEdges liczy jednak bezpośrednie krawędzie trasy, podczas gdy produkcyjny markRiverPath może dodać markRiverTransitEdgesOnPath. Oznaczenia mogą trafić też na sąsiednie pola. 95 pierwszych drzew należy określać jako spełniające model krawędzi ścieżek, bez potwierdzenia pełnej produkcyjnej walidacji. Model jest w tym miejscu relaksacją, więc jego odrzucenie nie jest podważone przez brak dodatkowego filtra. W przypadku przyszłego pozytywnego wyniku trzeba odtworzyć rzeczywiste znaczniki i użyć checkNoRiverRings, checkRiverEdgeContinuity oraz weryfikacji spójności sieci i rodziców. Enumerator dopuszcza też relief na pierwszym polu średniego, którego produkcyjne growRiverTreeBranch zabrania przed końcem ścieżki. To kolejna relaksacja, bez wpływu na bezpieczeństwo negatywnego wyniku.

## Konieczne warunki dla 492 tras

Uruchomiłem niezależną strategię screeningu, z generatorem pakietów z raportu 21. Pakiety generuję na trasę tylko raz z zakazem zajęcia własnego main. Duplikaty tego samego bitsetu zajętości w tej samej grupie kotwica/strona usuwam wyłącznie na potrzeby koniecznych warunków. Następnie:

1. Sprawdzam cztery niezależne grupy z czterema wzajemnie rozłącznymi pakietami solo i zgodnym rozstawem. Rekurencja pamięta użyte pola i odcina przypadek niewystarczającej sumy dostępnych pól lub grup.
2. Dla pary zachowuję pokrycie z oryginalnego scorera w równoważnej reprezentacji bitsetu BFS≤7, rozłączność main i limit 27 pól obu main.
3. W każdej kolejności sprawdzam istnienie czterech rozłącznych pakietów pierwszego po zarezerwowaniu pól drugiego main. Osobno sprawdzam istnienie czterech pakietów drugiego poza halo samego pierwszego main. Halo pełnego pierwszego drzewa zawiera to halo, więc warunek jest konieczny dla każdego wspólnego planu. Wyniki zapamiętuję po kluczu (trasa, bitset zakazu).

Z 492 tras 361 miało samodzielne cztery pakiety. Ze zgodnych 14 955 par main 4 816 miało obie strony zdolne do samodzielnego planu. Dało to 9 632 kolejności. 615 przetrwało rezerwację dla pierwszego drzewa, a **zero** przetrwało jednocześnie minimalne halo dla drugiego. Dokładny screen wykonał 538 019 węzłów i 10 739 wpisów cache, bez limitu i bez pełnego uruchamiania mapy.

## Następny ograniczony krok

Raport 17 odnotował 13 753 legalnych tras. Dotychczasowa próbka nie wystarcza do ścisłej blokady dla wszystkich dopuszczonych tras. Wyeksportować wszystkie z istniejącego wyczerpującego DFS M83, grupować po ujściu i zasięgu pokrycia, zakończyć solo screenem. Wstępnie odrzucić trasy, do których niemożliwe jest dołożenie czterech rozłącznych pakietów. Dla pozostałych indeksować zasięgi BFS i sprawdzać tylko pary, w których drugi zasięg zawiera dopełnienie pierwszego, mainy są rozłączne i zajmują najwyżej 27 pól razem. Kierunkowy screen wykonać dla obu kolejności, a drogie wspólne pakowanie tylko dla ocalałych. Cache można ograniczyć na grupę pierwszego ujścia bez zmiany kompletności. Deduplikacja tej samej zajętości pakietu służy tylko negatywnemu screenowi, gdyż warianty krawędzi nadal mogą wpływać na późniejszą walidację.

Niezmienione pozostają zatwierdzone geometria 3/1 i stopień ≤4 dla tej próby, dokładny próg 7, maska lądu, 1:4:16 i krótki wyjątek 8–56. Nie powtarzałem długich bramek. Zatrzymanie po budżecie musi pozostać wynikiem częściowym. Jeżeli żaden pełny komplet tras nie przejdzie tego relaksowanego ekranu bez limitu, będzie to ścisła blokada badanego modelu dla M83.
