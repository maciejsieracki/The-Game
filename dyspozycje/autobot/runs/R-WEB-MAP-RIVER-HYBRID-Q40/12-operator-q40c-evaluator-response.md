# Q40=C — odpowiedź na FAIL Evaluatora: próby pełnego drzewa na masach bez drzewa

**Podstawa:** kandydat `7782cfae`, ocena `c8550f39` (`42-evaluator-q40c.md`). Ten etap jest wyłącznie izolowaną diagnozą. Nie zmieniono progu 7, kontraktu 1:4:16, wyjątku cieku 8–56 ani pozostałych bramek. Bez push/deploy.

## Werdykt

Ocena FAIL pozostaje. Wykonałem tree-only próby na finalnych maskach lądu seed 42, w tym 12 niezależnych deterministycznych przebiegów dla masy 265 bez żadnego pełnego drzewa i 12 prób z szerszym wyszukiwaniem. Szersze losowanie zwiększyło koszt około 3,7×, lecz nie znalazło pełnego drzewa. Dane nie dowodzą geometrycznej niemożliwości, ale pokazują, że samo zwiększenie losowań nie rozwiązuje problemu.

Zidentyfikowano dwa twarde wąskie gardła:

1. Dla mas 145 i 83 domyślne `minLen=25` odrzuca każdą wybraną trasę główną przed próbą gałęzi. Próba diagnostyczna `minLen=12` przepuściła kilka mainów, ale nadal nie dała pełnego drzewa.
2. Dla masy 265 trasy główne się udają, lecz układ gałęzi nie dostarcza 4 średnich, z których każda ma 4 małe. Zwiększenie prób z 12×6 do 24×12 nie domknęło drzewa. Builder zachłannie zatwierdza pierwszą udaną geometrię gałęzi w każdym losowym porządku, bez cofnięcia pojedynczych branchy i wspólnego przeszukania kompletu 4 poddrzew.

Nie zmieniałem `minLen` ani długości gałęzi w produkcyjnym przebiegu. Adaptowanie `minLen` dla kompaktowych mas zmienia istniejącą regułę długości i wymaga decyzji właściciela/Evaluatora; samo obniżenie do 12 nie wystarczyło.

## Metoda i odtwarzalność

Jedna mapa Continents 168×120 seed 42 została wygenerowana raz na aktualnym kodzie kandydata. Następnie dla każdej próby użyto kopii heksów i pozostawiono jako ląd wyłącznie badaną, końcową masę; pozostały ląd zamieniono na wodę, wyczyszczono markery rzek i uruchomiono bezpośrednio `generateRivers`. Nie generowano ponownie pełnej mapy między próbami. Losowania są deterministyczne: `seed = (42 + 1) * 1000 + landMassSize * 10 + rep`.

Nowy diagnostyczny harness: `node gra/tools/river-tree-mass-diagnostic.cjs`. Tryb `--full-sweep` odtwarza 12 prób domyślnych i 12 prób 24×12 dla masy 265, oraz cztery próby domyślne dla 145 i 83. Harness jest diagnostyczny, nie jest bramką akceptacyjną. Zebrane wskaźniki i tuning są opcjonalne; bez callbacku oraz override ścieżka produkcyjna zachowuje dotychczasowe progi i algorytm.

## Masy i skuteczność prób

| Finalna masa | Wybrany test | Kandydaci ujść w masie | Kandydaty main / raw poniżej minLen / finalizer odrzucił / main po walidacji | Pełne drzewa | Najlepszy wynik gałęzi |
|---:|---|---:|---:|---:|---|
| 265 | 12 prób × 12 branch trials × 6 build attempts | 207 | 37 mainów przeżyło przez 12 seedów | 0 | maks. 2 valid medium; najlepszy przypadek miał 10 tributaries łącznie na tych valid medium |
| 265 | 12 prób × 24 × 12 | 207 | 39 mainów przeżyło przez 12 seedów | 0 | maks. 2 valid medium; brak kompletnego drzewa |
| 145 | standard `minLen=25`, seed rep 0 | 133 | 16 / 16 / 0 / 0 | 0 | do gałęzi nie doszło |
| 83 | standard `minLen=25`, seed rep 0 | 59 | 16 / 16 / 0 / 0 | 0 | do gałęzi nie doszło |
| 145 | diagnostyczne `minLen=12`, ten sam seed | 133 | 16 / 15 / 0 / 1 | 0 | maks. 0 medium |
| 83 | diagnostyczne `minLen=12`, ten sam seed | 59 | 16 / 12 / 0 / 4 | 0 | maks. 3 medium, brak drzewa |
| 265 | diagnostyczne `minLen=12`, ten sam seed | 207 | 22 / 16 / 0 / 6 | 0 | maks. 4 medium, ale tylko 1 z ≥4 tributaries (max 5 dla jednego medium) |

„Main po walidacji” to wejście do kosztownej próby branch buildera. W rozmiarach 145/83 przy `minLen=25` wszystkie 16 kandydatów zostało odrzuconych jako krótkie raw ścieżki; `finalizeMainRiverPath` nie odrzucił żadnego z dłuższych, bo nie było takich wejść.

Koszt samego buildowania dla masy 265:

| Konfiguracja | Zrealizowane próby budowania | Łączny `buildMs` | Pełne drzewa |
|---|---:|---:|---:|
| 12×6, 12 seedów | 222 | 65,363 ms | 0 |
| 24×12, 12 seedów | 468 | 241,396 ms | 0 |

To czas tylko prób branch buildera, bez jednorazowego kosztu mapy i pomiarów głównych tras. Różne losowania mogą odwiedzić inną main geometrię, więc nie jest to dowód niemożliwości ani kontrolowany benchmark porównujący identyczny zestaw dróg; jest to pomiar skuteczności i kosztu zadanych przestrzeni prób na tej samej masce lądu.

## Dokładne deterministyczne przypadki

- M265, seed rep 0, standard 12×6: 207 kandydatów ujścia; 5 mainów przeszło minLen/finalizer; 5 pełnych prób drzewa zawiodło; najlepszy wynik to 2 kwalifikujące się medium i 10 tributaries; 30 build attempts, 7,989 ms w builderze; końcowy wynik: brak ścieżek po egzekwowaniu hierarchii.
- M265, ten sam rep/seed, 24×12: 207 ujść; 2 mainy przeszły walidację; obie pełne próby zawiodły już przed kwalifikującym medium; 24 build attempts, 4,880 ms; końcowy wynik: brak ścieżek.
- M145 i M83, seed rep 0, standard: odpowiednio 16/16 i 16/16 raw mainów poniżej `minLen=25`, zero build attempts.
- M265 `minLen=12`: 6 mainów, maks. 4 medium, lecz tylko jedno medium przeszło wymóg dzieci; najlepsze medium miało 5 tributaries. `riverTreePruneToRatio`/finalna walidacja słusznie odrzuca niekompletny tree.

Wyniki 57/59 nadal są poza short-stream wyjątkiem w niezmienionym teście granic. Nie dodano żadnego samodzielnego cieku dla tych wielkości. Raport nie twierdzi, że w badanym seedzie istnieje końcowa masa 57 lub 59, która dostała pełne drzewo — zweryfikowano granicę wyjątku, nie pełną wykonalność każdego rozmiaru.

## Ograniczający mechanizm i właściwy kierunek

W `generateRiverTree` wybór main mouth priorytetyzuje coast gap, ale dopiero po wybraniu konkretnego main sprawdza jego kompletność. Main, który nie uzyska pełnych 4×(4), jest rollbackowany; mouth trafia do `failed`, więc ten sam outlet nie dostaje alternatywnej geometrii main. W `riverTreeAddBranches` mieszają się punkty odgałęzień, ale dla każdego punktu wybierana jest pierwsza gałąź spełniająca filtry. Następne medium/tributary musi wtedy pasować do już zajętych pól.

Ograniczenia geometrii gałęzi to m.in.: minimalne `seaDist` (3 dla średnich / 2 dla tributaries), attachment na heksie z mniej niż 4 krawędziami, brak ponownego zajęcia heksu, odstęp od obcych rzek, zakaz wrap/loop i przycięcia przez `trimRiverPathRings`; dla medium dodatkowo rozstaw attachmentów 5 po tej samej stronie i 2 po przeciwnej. Na końcu twarda reguła wymaga 4 valid mediums, a każde z nich musi mieć co najmniej 4 tributaries. Raportowane dane wskazują, że lokalne losowe przestawianie kolejności nie obchodzi tych ograniczeń.

Potencjalna zmiana algorytmu, która nie luzuje żadnej bramki: search z backtrackingiem/beam search po kompletnych poddrzewach. Dla kandydata main należy zachować kilka tras oraz alternatywne ścieżki medium/tributary; ocenić kompletność całych 4 gałęzi średnich, odrzucić tylko niekompletny wariant i dopiero spośród kompletnych drzew wybrać ten z największym pokryciem brakujących luk wybrzeża. To zastępuje kosztowne ślepe zwiększanie liczby losowych permutacji. Dla mas 83/145 pozostaje osobne pytanie o `minLen=25`: jeżeli długość głównej rzeki jest twardą bramką, budowanie drzewa na tych końcowych masach może wymagać geometrii, która mieści tak długą main; jeżeli właściciel dopuści lokalną długość głównej, eksperyment `minLen=12` pokazuje, że nadal trzeba rozwiązać branch feasibility.

## Weryfikacja

Po zmianie diagnostycznej: `npx tsc --noEmit -p tsconfig.json` — zaliczony; `node tools/river-tree-proportion-test.cjs --quick` — **68/68**. Duża bramka ujść z raportu 11 pozostaje czerwona i nie została ponownie poluzowana ani pominięta. Brak gotowości do integracji.
