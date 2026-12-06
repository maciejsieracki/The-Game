# FAKTY — R-WEB-MAP-RIVER-MAX-PER-LEVEL-EVERY-LAND-DECISION-Q74 (jedyne źródło faktów turnieju)
Źródło: runs/R-WEB-MAP-RIVER-MAX-PER-LEVEL-EVERY-LAND-RULES-REANALYSIS-Q1/10-operator-claude.md (FC PASS-WITH-NOTES, pomiary w pomiary/). Pomiar: generator w Node, ziarna 42/7/123, mapy Mały i Standardowy (kontynenty, pangea, wyspy, Ziemia), poziomy Rzeki Mało/Normalnie/Dużo; „rzeka” = pojedyncza ścieżka rzeczna na mapie (każdy rodzaj: główna, średnia, krótki ciek).

## Zgłoszenie właściciela (2026-12-06, dosłownie)
„Znalazło się rozwiązanie, żeby na każdym poziomie, jeżeli chodzi o ilość rzek, rzek było jak najwięcej, w zależności od poziomu oraz na każdym lądzie, niezależnie od wielkości lądu. Przeanalizuj wszystkie reguły ponownie.”
Wcześniejsze zasady właściciela (2026-08-02, wdrożone): zasady dla kontynentu mają obowiązywać dla każdej wyspy (nie generować lądu bez rzek); nie powinno być żadnego limitera ilości rzek — rzeki mają się generować zgodnie z zasadami tak długo, jak się da. Ta sama reguła dla gracza i AI (jeden generator świata).

## Stan obecny (kandydat najbliższej wersji; „main” = wersja obecnie wdrożona)
1. Najmniejsze lądy (do 8 pól): z 483 takich lądów 429 (89%) nie ma ŻADNEJ rzeki. Poziom Rzeki (Mało/Normalnie/Dużo) nie zmienia tego wcale (np. mała mapa z wyspami: 0,15 rzeki na ląd na każdym poziomie). Na wersji wdrożonej: 362 z 432 (84%) takich lądów bez rzeki.
2. Lądy od 9 do ok. 79 pól: każdy ma rzeki (0 lądów bez rzeki powyżej 8 pól w kandydacie; w wersji wdrożonej 99 z 1299 = 7,6% bez rzeki), ale poziom Dużo daje tam prawie tyle samo rzek co Normalnie (np. mała mapa, kontynenty: 2,82 / 3,00 / 3,05 rzeki na taki ląd dla Mało / Normalnie / Dużo; różnica Dużo vs Normalnie ≈ +2%).
3. Lądy średnie i duże oraz pangea: poziom działa, ale słabo. Dużo ma o 0–16% więcej rzek niż Normalnie (liczba wszystkich rzek na mapie, średnia po 3 ziarnach): mała kontynenty 311 / 323 / 338; standardowa kontynenty 497 / 585 / 610; standardowa wyspy 655 / 836 / 972; standardowa pangea 427 / 488 / 556; mała Ziemia 99 / 122 / 135.
4. Pokrycie dużych lądów rzekami (odsetek pól w odległości ≤1 od rzeki): duża masa ok. 0,57 (Mało) → 0,63 (Normalnie) → 0,68 (Dużo); pangea standardowa 0,64 → 0,69 → 0,73.
5. W wersji wdrożonej (main) Dużo NIE daje więcej rzek niż Mało ani Normalnie (różnice w granicach szumu: np. standardowa kontynenty 235 / 235 / 229 rzek).
6. Niemonotonia: mała pangea — Mało (223 rzek) ma więcej niż Normalnie (201). Przyczyna NIE ZMIERZONO (hipoteza: zmiana wymaganej długości przesuwa późniejsze losowania).
7. Jedna z wcześniejszych decyzji właściciela (zmniejszenie górnego limitu rzek poziomu Dużo z 8 do 6) prawdopodobnie nie ma wpływu na grę w obecnym sposobie generowania — NIE ZMIERZONO, do weryfikacji.

## Dlaczego (przyczyny — wnioskowane z kodu, bez próby kontrolnej; NIE ZMIERZONO mutacją)
- Dla lądów poniżej ok. 57 pól mnożnik poziomu Rzeki nie działa: ten mechanizm liczy rzeki tylko dla większych lądów, a małe dostają rzeki z dosiewania pokrycia (które nie zależy od poziomu Mało/Normalnie/Dużo poza gęstością siatki).
- Lądy do 8 pól nie mają dopuszczalnego ujścia/trasy (limit ujść ok. 2 przy tak małym lądzie, wymagana odległość od morza).
- Na poziomie Dużo wymagana minimalna długość rzeki głównej jest WIĘKSZA (35 pól) niż na Normalnie (25) i Mało (15) — to utrudnia generowanie głównych rzek na małych lądach przy Dużo (na wyspach standardowych: rzek głównych Mało 7,0 / Normalnie 3,7 / Dużo 0,7 na mapę — odwrócenie poziomów dla rzek głównych; hipoteza zgodna z danymi, NIE potwierdzona próbą kontrolną; tę liczbę podał Operator r1, Final Control jej nie przeliczał).

## Koszt czasu generowania
- Obecny kandydat jest wolniejszy od wersji wdrożonej na pangei (standardowa, Dużo, ziarno 42: 54,9 s vs 24,4 s, load ~1–2,3, pojedyncze przebiegi); na kontynentach wynik niejednoznaczny (80 s vs 144 s przy innym obciążeniu) — pomiar czasu orientacyjny, NIE porównywalny rzetelnie.
- Osobna poprawka przyspieszająca (gotowa, mapy identyczne) skraca generowanie pangei standardowej Dużo ok. 2,1× (z ok. 55–58 s do ok. 26–27 s).
- Wpływ każdego wariantu poniżej na czas: NIE ZMIERZONO (szacunek Operatora: A ok. +10–20%, bez pomiaru).

## Warianty wypracowane w analizie (skutek dla gracza)
A. „Dużo daje rzeki także na małych lądach” (najmniejsza zmiana): także lądy 5–56 pól dostają rzeki na wyższych poziomach; lądy do 8 pól dostają krótką rzekę przy brzegu. Za: tanie; bezpośrednio trafia w „każdy ląd”. Przeciw: krótkie rzeki mogą wyglądać „przyklejone” do brzegu; stawia pod znakiem zapytania regułę odstępu od morza (jeden z testów jest już czerwony przed zmianą). Wpływ czasu NIE ZMIERZONO (szacunek +10–20%).
B. „Poziom działa na każdym lądzie”: mnożnik poziomu obejmuje także małe lądy — Dużo ma o 1–2 rzeki więcej niż Normalnie także na małych wyspach; dla Dużo mniejszy wymóg długości na małych lądach. Za: poziomy różnią się wszędzie; zgodne z zasadą właściciela. Przeciw: więcej zmian w generatorze; ryzyko naruszenia proporcji rzek (1 główna : 4 średnie : 16 małych) na małych lądach; czas NIE ZMIERZONO.
C. „Jak najwięcej wszędzie” (największa zmiana): Dużo jak Normalnie co do wymaganej długości, więcej dopuszczalnych ujść i gałęzi, wyższy mnożnik poziomu; najwięcej rzek na każdym poziomie i lądzie. Za: największy wzrost; w pełni zgodne z zasadą „jak najwięcej”. Przeciw: koszt czasu (pangea już wolniejsza); więcej krótkich sztucznych rzek; największe ryzyko regresji testów rzek; czas NIE ZMIERZONO.
(Warianty różnią się skutkiem dla gracza. Właściciel pisze, że „znalazło się rozwiązanie” — jego własny pomysł NIE jest opisany w zgłoszeniu; pytanie ma więc dać mu możliwość wskazania własnego rozwiązania w „Inne”.)

## Decyzje do rozstrzygnięcia (o grze)
1) Czy małe lądy (do 8 pól) mają dostawać rzeki, także krótkie, przy samym brzegu? 2) Czy Dużo ma być wyraźnie większe od Normalnie także na małych i średnich lądach? 3) Czy akceptowany jest dłuższy czas generowania mapy? Zasada obejmuje gracza i AI tak samo.
