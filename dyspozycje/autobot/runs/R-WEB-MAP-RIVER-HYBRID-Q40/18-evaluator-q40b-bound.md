# Niezależna ocena wspólnego planowania Q40 B

**Werdykt:** BLOCK dla modelu z raportu 17.
**Oceniany zdalny SHA:** 48e1a3aa0cb0d108adcd810df808bf935452cf41, codex/q40-c-small-streams.
**Dowody:** /dev/shm/q40-eval-bound/tails.cjs, scorer z powyższego SHA, snapshot Continents 168×120 s42. Raport nie wymaga ponowienia długiej bramki ani zmian w WIP.

## Minimalna liczba drzew

Bramka ocenia największy spójny komponent wybrzeża. Punkty pokrycia to pola wybrzeża w promieniu jednego heksa od pięciu ostatnich punktów koryta głównego, które spełniają warunki seaDist w scorerze. Przejście od pokrycia do wyniku to BFS na wybrzeżu. Na masach ≥57 krótkie cieki i dopływy nie pokrywają brzegu.

Na każdej badanej masie wyliczyłem każdy prosty, sąsiadujący ogon lądowy długości 1..5 kończący się przy otwartym morzu. W pierwszym wariancie poza ostatnim heksem wymagam seaDist≥2 zgodnie z grafem prototypu. Pomijam ograniczenia kątów, meandrów, reliefu i rozwijalności w pełny przebieg. Jest to nadzbiór ogonów raportu 17; również każdy dłuższy bieg daje jeden z wyliczonych ogonów, a scorer pomija wcześniejsze pola. Dla każdego wywołuję oryginalny worstMainRiverCoastMouthGapOnMass. Drugi wariant nadzbioru dopuszcza również seaDist=1 na całym ogonie.

| Masa | Heksy z seaDist≥2 | Ogony z buforem | Min gap z buforem | Ogony bez bufora | Min gap bez bufora |
|---:|---:|---:|---:|---:|---:|
| 83 | 49 | 3 864 | 11 | 9 673 | 11 |
| 145 | 59 | 5 624 | 18 | 19 615 | 18 |
| 265 | 153 | 14 626 | 26 | 35 766 | 26 |

Na wszystkich potrzebne są co najmniej dwa główne koryta w tym modelu. Dotychczasowe 12 na M83 jest wynikiem z próbki top20/ujście. 11 wyżej jest dolną granicą wszystkich dozwolonych tras, także tych pominiętych przez ranking.

## Sprzeczność budżetu heksów M83 i M145

growRiverTreeBranch odrzuca seaDist<2 oraz każdy nowy heks zajęty przez istniejące koryto. Gałęzie mogą współdzielić swój punkt połączenia z rodzicem, który nie wchodzi do ich długości netto. Raport 17 utrzymuje mediumNet≥3 i smallNet≥1. Każde drzewo wymaga więc co najmniej 4×3 +16×1 =28 nowych heksów seaDist≥2 na gałęzie. Dwa drzewa potrzebują 56. M83 ma 49. Samym zwiększaniem budżetu nietrafionej heurystyki nie da się temu zaradzić.

M145 ma 59 heksów seaDist≥2. W modelu raportu 17 dopływy średnie dołączają wyłącznie do wewnętrznych węzłów głównego koryta. Limit czterech krawędzi na heksie daje maksymalnie dwie gałęzie na węzeł z dwiema krawędziami rodzica. Cztery średnie gałęzie potrzebują co najmniej dwóch takich węzłów. Zarówno węzły, jak i źródło głównego koryta należą do seaDist≥2 w grafie prototypu. Dwa drzewa potrzebują przynajmniej 2×(28+3)=62 wobec 59. Dowód nie wymaga założenia o restrykcyjniejszym rozstawie kotwic. Dla M265 sama granica dwóch drzew nie rozstrzyga.

## Granice i następny eksperyment

Dowód dotyczy pełnych drzew z lądowymi ujściami oraz aktualnego modelu wyboru i zajmowania heksów. Nie jest uniwersalnym dowodem niemożliwości B. Jeżeli B może dopuścić lądowe końcówki gałęzi na seaDist=1 bez dodatkowych ujść, powstaje przestrzeń do eksperymentu. M83 potrzebuje przy dwóch drzewach co najmniej 56+6−49=13 gałęziowych heksów przybrzeżnych przy zachowaniu grafu głównego biegu. Poluzowanie tylko odstępów i długości przy dotychczasowych kotwicach nie rozwiązuje modelu: każdy średni potrzebuje co najmniej dwóch węzłów wewnętrznych dla czterech dopływów, więc jego minimum netto pozostaje 3.

Po wyjaśnieniu zakresu można niezależnie generować krótkie pakiety średni+4 jednopolowe dopływy, enumerując wszystkie możliwe kierunki zamiast wybierać losowy najlepszy. Kodować pakiety w bitsetach zajętych heksów i zasięgu pokrycia, dopasować cztery kompatybilne pakiety na trasę główną i wybierać zgodne drzewa pokrywające wszystkie heksy wybrzeża w promieniu 7. Zaczynać od najrzadszej wymaganej kotwicy lub najgorzej pokrytego heksa. Tak powstaje poszukiwanie inne od poszerzania top-N przy tej samej heurystyce. Bez autoryzacji zmiany twardego bufora gałęzi albo reguł umiejscowienia junction nie wdrażać takiej modyfikacji. Zachować 1:4:16, limit 7 i wyjątek 8–56.
