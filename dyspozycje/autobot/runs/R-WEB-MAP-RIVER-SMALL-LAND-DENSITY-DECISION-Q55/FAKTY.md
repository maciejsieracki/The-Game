# FAKTY — R-WEB-MAP-RIVER-SMALL-LAND-DENSITY-DECISION-Q55 (jedyne źródło faktów dla pytania)

Źródło: raporty rundy 5 tematu R-WEB-MAP-RIVER-Q47B-COAST-STREAMS-Q1 (obrona i kontrola końcowa), pomiar generatora: mapa 84×60 (standardowa), udział lądu 30%, najwyższa gęstość rzek, 3 ziarna (42, 7, 777), po jednym biegu na ziarno; porównano: obecną grę (baza), kod z decyzją Q40=C (krótkie samodzielne rzeki do morza na lądach 8–56 pól zamiast układu drzewa 1:4:16 na małych lądach) i kandydata wdrożeniowego (Q40=C plus rozszerzenie na lądy od 57 pól).

## Sytuacja w grze
- Właściciel wcześniej zdecydował (Q40=C): na lądach 8–56 pól mają być krótkie samodzielne rzeki do morza (2–8 pól długości), a układ drzewa rzek 1:4:16 obowiązuje na większych lądach.
- Pomiar pokazał skalę skutku na mapach typu „wyspy” przy najwyższej gęstości rzek: liczba ścieżek rzek: obecna gra 100 / 95 / 90 (ziarna 42 / 7 / 777); po Q40=C 29 / 36 / 38; kandydat (Q40=C + rozszerzenie) 53 / 61 / 62 — wszystkie krótkie. Rodzaje (ziarna 42 i 7): obecna gra miała duże, średnie i małe rzeki (ziarno 42: 58 głównych, 36 średnich, 6 dopływów; ziarno 7: 54, 30, 11), a po Q40=C na wyspach zostają tylko krótkie rzeki. Liczba pól zajętych przez rzeki (ziarna 42 i 7): obecna gra 924 i 884; po Q40=C 150 i 163. Dla kandydata liczby pól rzek na wyspach nie podano w raporcie (NIE zmierzono).
- Na mapach typu „kontynenty” (duże lądy) liczba ścieżek rośnie: obecna gra 73 / 72 / 69, kandydat 100 / 118 / 62 (hierarchia drzew zostaje).
- Przyczynę (dlaczego Q40=C usuwa wszystkie duże, średnie i małe rzeki na wyspach) wskazano jako skutek decyzji Q40=C, nie wariantu rozszerzającego; w kodzie Q40=C nie rozstrzygnięto, czy to zamierzone dla każdego rozmiaru małego lądu.
- NIE zmierzono: wygląd wysp w grze po zmianie, odczucie gracza, mapy innej wielkości, ziarna inne niż trzy.

## Kierunki (jedna decyzja: co z gęstością rzek na małych lądach/wyspach)
- Kierunek 1: wdrożyć jak jest — wyspy mają tylko krótkie rzeki do morza (kilkadziesiąt na mapę, rzek jest wyraźnie mniej niż w obecnej grze); bez dodatkowej pracy.
- Kierunek 2: dodać więcej krótkich rzek na małych lądach, by na wyspach było więcej rzek; ile i jaki koszt czasu generowania — NIE zmierzono.
- Kierunek 3: przywrócić układ drzewa rzek (duże/średnie/małe) na małych lądach od pewnej wielkości, a krótkie rzeki zostawić tylko na najmniejszych; cofa część decyzji Q40=C; wynik NIE zmierzony.
