# FAKTY — R-WEB-MAP-RIVER-Q56A-DECISION-Q63 (jedyne źródło faktów dla turnieju C-018)
Źródła: runs/R-WEB-MAP-RIVER-Q56A-INTERIOR-COVERAGE-Q1 (refs/keep/RIVQ56A-r4-op = 9f23c3041, -cand = 57f85f60e, -fc raport = e7425d8bb); poprzednia decyzja właściciela Q56=A: „dokładać krótkie rzeki do morza, aż pokrycie wnętrz dużych lądów wróci do dawnego poziomu; odstęp między ujściami rzek zostaje w limicie” i Q61=A (pełny układ rzek na większych małych lądach — osobny temat po tym).
## Sytuacja w grze
Po poprzednich poprawkach generatora map (rzeki do morza, czytelne odstępy ujść) wnętrza dużych kontynentów miały mniej rzek niż dawniej. Właściciel wybrał dokładanie krótkich rzek do morza, aż „średnia odległość pola lądu od najbliższej rzeki” wróci do dawnego poziomu (z tolerancją +10%), przy zachowanym limicie odstępu ujść.
## Co zmierzono po czterech rundach (Operator Sonnet w rundzie 4; Final Control: nie nadaje się do integracji, bo test tematu czerwony 59 zaliczonych / 10 niezaliczonych)
- Średnia odległość od rzeki ≤ dawny poziom +10% na 13 z 15 map (gęstość rzek mało/średnio/dużo × Kontynenty ziarna 42/7/777 i Ziemia ziarna 42/7). Dwie mapy poza progiem: Kontynenty ziarno 42, gęstość „mało” (średnia 0,968 wobec progu 0,853) i Kontynenty ziarno 7, gęstość „średnio” (0,757 wobec 0,723).
- Sprawdzone na trzech NOWYCH ziarnach (101, 202, 303) × 3 gęstości na Kontynentach 84×60: próg +10% niespełniony w 3 z 9 przypadków (do +31% średniej odległości).
- Odstęp między ujściami rzek: nowa wersja 0 naruszeń limitu na wszystkich mapach; dawna wersja (stan sprzed tej zmiany, główna gałąź) łamie limit 1–7 razy na tych samych 9 mapach.
- Liczba odrębnych rzek (ścieżek): nowa wersja ma na Kontynentach 217–272 wobec dawnych 69–81 (ok. 3 razy więcej); na Ziemi 2,0–2,5 razy więcej niż dawne (137–172 wobec 51–70). Liczba POLE rzek (suma pól zajętych przez rzeki): na Ziemi 1,22–1,34 raza dawnych (poprzednia wersja tej zmiany miała 1,8–2,2 raza).
- Suwak gęstości rzek: „mało” < „średnio” < „dużo” działa dla pól rzek na wszystkich mapach i dla liczby rzek na Ziemi; na Kontynentach liczba rzek NIE jest rosnąca (ziarno 42: 244/279/268; ziarno 7: 258/258/255).
- Część dołożonych rzek to krótkie 2-polowe kikuty przy brzegu: obniżają średnią odległość, ale nie sięgają wnętrza. Wygląd w grze NIE ZMIERZONO w przeglądarce.
- Czas generowania mapy: +2,4% (Kontynenty 42) i +0,4% (Ziemia 42) wg Operatora; niezależnie NIE ZMIERZONO.
- Dodatkowo: cel pokrycia był strojony na zmierzonych ziarnach (ryzyko przeuczenia — potwierdzone brakiem spełnienia na 3 z 9 nowych przypadków).
- Limit rund: wykorzystano 4 z 5 możliwych rund tego tematu; ewentualna runda 5 byłaby ostatnia.
## Warianty do decyzji właściciela (orkiestrator tylko streszcza skutki)
A) Wdrożyć obecny stan jako wynik Q56=A: większość map wraca blisko dawnego pokrycia wnętrz (13 z 15 i 6 z 9 nowych), limit ujść zachowany na wszystkich mapach, ale ok. 2–3 razy więcej odrębnych rzek niż dawniej (część to krótkie kikuty) i na kilku mapach pokrycie nadal wyraźnie gorsze (do +31%); kryteria testu zostaną dopasowane do zmierzonych wartości.
B) Zmienić cel: zaakceptować luźniejszy próg pokrycia (np. do +30% zamiast +10%) i/lub limit liczby rzek; wartości progów ustala właściciel (co najmniej: próg pokrycia, dopuszczalna liczba odrębnych rzek względem dawnej).
C) Jedna ostatnia runda poprawek algorytmu (runda 5 z 5): spróbować zbliżyć wszystkie mapy do progu +10% i uporządkować liczbę rzek; bez gwarancji — jeśli się nie uda, po rundzie 5 wracamy do właściciela z A lub B.
Rekomendacja orkiestratora: A — zmierzone wyniki są bliskie celowi na większości map, a każda kolejna runda zmienia mapy (i kosztuje czas oraz limit); decyzja o progach zostaje w B, jeśli właściciel woli ostrzejszy cel.
Uwaga: powtarzalność map (Q59=A) i układ rzek na małych lądach (Q61=A) są osobnymi, zatwierdzonymi tematami; zmiana generatora rzek wejdzie jedną falą razem z nimi, po osobnej zgodzie na falę.
