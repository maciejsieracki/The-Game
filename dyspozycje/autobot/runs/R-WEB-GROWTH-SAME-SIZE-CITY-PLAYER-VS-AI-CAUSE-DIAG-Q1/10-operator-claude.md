STATUS: PASS-WITH-NOTES
DOMAIN: GAME (diagnoza i pomiar; zero zmian kodu gry)
TEMAT: R-WEB-GROWTH-SAME-SIZE-CITY-PLAYER-VS-AI-CAUSE-DIAG-Q1
GOAL: ustalić PRZYCZYNĘ różnicy wzrostu %/turę miasta gracza vs miasta AI tej samej wielkości, kodowo i eksperymentem kontrolowanym; zero zmian w repo.
BAZA: a6529ed8a594f0304ee4c7dfcd59eb543f04f319 (origin/main). Runda 3/5. Operator SONNET (haikuFailures=2 wg dopisku RUNDA 3).

## Streszczenie skutku dla gracza (bez nazw funkcji)
Miasto gracza rośnie wolniej niż miasto komputera tej samej wielkości, i to wyraźnie: w pomiarze na żywo (4 światy po 40 tur, poziom Normalny) miasto gracza o 3 mieszkańcach rosło o ok. 5 % na turę, komputera o ok. 16 %; przy 6 mieszkańcach gracz 0,5 %, komputer 10,5 %. Nie znalazłem jednego „błędu”, który to powoduje. Różnica składa się z kilku przyczyn:
1. Zamierzone przewagi komputera, zapisane w decyzjach właściciela: (a) komputer ma +10 pkt zadowolenia z kultury i religii (to samo ustawienie „kultura i religia: trudny” u obu stron, ale granice komputera są szersze), co daje mu ok. +1,5 pkt % wzrostu na turę; (b) komputer przez pierwsze 40 tur nie płaci utrzymania wojska (także żywności), gracz płaci od tury 16; przy maksymalnym koszcie jednostek wojsko gracza zjada 16 żywności na turę, racja spada do najniższej i miasto gracza o 5+ mieszkańcach nawet MALEJE (−1,5 %/turę), mimo 99 sztuk żywności w magazynie; (c) gracz ustala racje z bieżącej produkcji, a nie z zapasu (jest przełącznik „Korzystaj z zapasów”, domyślnie wyłączony): po jego włączeniu gracz zyskuje ok. +0,8–1,0 pkt % na turę, ale magazyn schodzi do zera.
2. Przewagi gracza, które zmniejszają różnicę: +1 pkt % za poziom Normalny i premia cywilizacji (Egipt +3 vs średnio +2,2 u komputera; do tego rywale Egiptu nie mają premii cywilizacji, więc to częściowo skutek wyboru cywilizacji w teście).
3. Większa część reszty to NIE reguła, tylko stan ekonomii w moim pomiarze: gracz testowy ma jedno miasto, nic nie buduje (zero budynków, zero ulepszeń pól), nie ma zapasu surowców, więc brakuje mu średnio 2 surowców obywateli (komputer 0,6), nie ma Spichlerza, ma mniej szczęścia z budynków i droższe podatki. Komputer ma wiele miast ze wspólnym magazynem (zapas żywności imperium AI: 105 przy miastach 2–4 mieszkańców, 193 przy 5+; gracz w wariancie B: 23 i 89, w E: 2 i 5) i dużo ulepszeń (0,9–2,5 pola uprawy w zasięgu miasta, gracz 0). Po dołożeniu graczowi budynków komputera i zasad racji komputera luka maleje z 8,9 do 6,1 punktu procentowego na turę (gracz 5,5 → 6,9; komputer 14,4 → 13,0; wiersz „Luka” w BCDE-porownanie.md, warianty B i E). Pozostałe 6,1 punktu (68 % luki) jest NIEUSTALONE: może wynikać z tego, że gracz testowy ma jedno miasto i nic nie buduje, ale tego nie zmierzono, bo wymaga pomiaru gracza aktywnego.
Wniosek: nie mierzono jeszcze gracza aktywnego (z budowaniem). Decyzje do właściciela dotyczą trzech zamierzonych przewag (patrz sekcja pytań), nie „naprawy błędu”.

## Co zrobiono
Wszystko w KOPII gry poza repo (nic w gra/, gra-robocza/, WERSJE.md, rust-port/). Odtworzenie: pomiary/e3-r3/narzedzia/ODTWORZENIE.txt. Kopia z rozszerzonym zrzutem per miasto z silnika tury: rozbicie WZROST% na składniki prosto z silnika (Racja po klampie, małe miasto, Spichlerz, zdrowie, szczęście, premia cywilizacji, premia trudności gracza, zaopatrzenie, mnożnik tempa), flaga nakarmione, produkcja i koszt racji, zapasy imperium przed/po, koszt armii, rozbicie Szczęścia na linie, braki surowców obywateli, lista budynków, ulepszenia pól w zasięgu 2 i 3 (z poprawnym kluczem właściciela, z terytorium), rodzaj właściciela (gracz / AI / miasto-państwo / barbarzyńca). Analiza tylko gracz i cywilizacje AI (miasta-państwa, kopie i barbarzyńcy wykluczeni).
Matryca: 4 ziarna (42, 7, 123, 4242) × 40 tur, poziom trudności Normalna, cywilizacja gracza Egipt, Racja 6 (maks.) i Praca na ulepszenia 100% (maks.) dla każdego właściciela, kultura/religia „trudny” u obu, barbarzyńcy „trudny”, tempo wzrostu ludności „wysoki” (×1,5, domyślne w kopii; wspólne dla wszystkich; pomnaża tylko wartości dodatnie).

Warianty (każdy 4 ziarna × 40 tur):
- B: baza zasad, koszt jednostek „normalny”.
- C: jak B, ale gracz bez bilansu z przepływu i bez klampu Racji (jak komputer; odpowiednik włączonego „Korzystaj z zapasów”).
- D: jak B, ale miasto gracza dostaje za darmo budynki typowe dla miast AI (Spichlerz, Garncarnia, Stolarnia, Kamieniarski), skarbiec dopełniany do 500 (inaczej utrzymanie budynków blokuje turę).
- E: C + D (gracz z zasadami racji komputera i budynkami komputera).
- X (wysoki koszt jednostek, tzn. maksimum wg ZASADY TESTOWANIA) i Cw (C przy wysokim koszcie, tylko ziarno 7).

### ODSTĘPSTWO od maksimum (ZASADA TESTOWANIA)
Koszt jednostek „wysoki” (maksimum) uniemożliwia dokończenie matrycy: w 3 z 4 ziaren (42 T22, 123 T22, 4242 T18) gracz nie może zakończyć tury: „Nawet maksymalny podatek nie wystarczy — zmniejsz wydatki (rozwiąż jednostki)” (pomiary/e3-r3/wyniki/X-wysoki-blokada-skarbca.txt). Dla tych ziaren mam dane tylko do T18–22. Pełne 40 tur przy maksymalnym koszcie jest tylko dla ziarna 7 (X i Cw). Seria główna (B/C/D/E) użyła „normalny”. NIE ZMIERZONO przy maksimum kosztu jednostek dla wyniku głównego: jedyny pełny pomiar przy maksimum to ziarno 7 (n gracz = 36); wpływ odstępstwa: przy „wysoki” koszt armii gracza 16 żywności/turę (vs ok. 3–4 przy „normalny”), czyli racja gracza spada mocniej (patrz tabela X).

## Tabela: wejście | gracz | AI | różnica (wariant B, T5–T40, ten sam rozmiar miasta, wagi = rozkład rozmiarów miasta gracza; punkty % na turę PRZED tempem)
| Wejście wzrostu | Gracz | AI | Różnica AI−gracz | Status |
|---|---|---|---|---|
| Racja (składnik) | −0,77 | +3,14 | +3,92 | zamierzone + stan (patrz werdykt) |
| Małe miasto (bonus do pop 6) | 2,29 | 2,29 | 0 | to samo |
| Spichlerz | 0 | 0,35 | +0,35 | stan (gracz nic nie buduje) |
| Zdrowie | 0 | 0,02 | +0,02 | pomijalne |
| Szczęście (floor(netto/10)) | 0,49 | 2,76 | +2,27 | zamierzone (+10 kultury) + stan |
| Premia cywilizacji | 3,00 | 2,16 | −0,84 | zamierzone, na korzyść gracza |
| Premia trudności gracza (Normalna) | 1,00 | 0 | −1,00 | zamierzone, na korzyść gracza |
| Zaopatrzenie (−1 pkt % za brak surowca obywateli) | −2,01 | −0,63 | +1,39 | stan (gracz: 2,0 braków, AI 0,6) |
| Inne (mnożnik Porządku) | −0,35 | −0,51 | −0,16 | — |
| RAZEM przed tempem | 3,64 | 9,58 | +5,94 | — |
| Tempo ×1,5 (tylko wartości dodatnie) | +1,82 | +4,79 | +2,97 | wspólne ustawienie; powiększa lukę, nie jest asymetrią |
| RAZEM po tempie (to jest WZROST% w panelu) | 5,46 | 14,37 | +8,92 | n gracz = 135 obserwacji (4 ziarna) |
Źródło: pomiary/e3-r3/wyniki/B-rozbicie.md. Uwaga: administrator NIE jest wejściem (r1); „premia AI” z ai-difficulty-bonus nie jest wejściem wzoru wzrostu (wpływa najwyżej pośrednio przez Pracę).

Wzrost wg rozmiaru (B, nominalny po tempie / faktyczny): pop 3: gracz 4,78 % / AI 16,31 %; pop 4: 3,34 / 13,31; pop 5: 2,25 / 11,75; pop 6: 0,51 / 10,47 (pomiary/e3-r3/wyniki/B-rozbicie.md).

## Rozbicie luki na przyczyny (kontrfaktyk: podmiana JEDNEGO składnika gracza na średnią AI tego samego rozmiaru, wzór silnika na zmierzonych składnikach; B-kontrfaktyk.md). Luka po tempie 8,92 pkt %
| Podmieniony składnik | Przyrost wzrostu gracza (pkt %) | Część luki |
|---|---|---|
| Racja | +5,88 | 66 % |
| Szczęście (wszystkie linie) | +3,41 | 38 % |
| – z tego linia Kultura (+10 u AI) | +1,50 | 17 % |
| – z tego Zaopatrzenie obywateli (część szczęścia) | +1,11 | 12 % |
| – z tego Budynki+Wealth+Osiedle | +0,59 | 7 % |
| – z tego Wysokie podatki | +0,47 | 5 % |
| – z tego Religia | +0,04 | 0 % |
| Zaopatrzenie (składnik wzrostu) | +2,08 | 23 % |
| Spichlerz | +0,52 | 6 % |
| Premia cywilizacji → średnia AI | −1,22 | −14 % |
| Premia trudności gracza → 0 | −1,44 | −16 % |
Składniki nie sumują się (podłoga/10 i mnożnik tempa są nieliniowe; premie gracza działają przeciwnie).

## Kontrole w grze (zmiana tylko w kopii), luka AI−gracz przy tym samym rozmiarze, po tempie (BCDE-porownanie.md)
| Wariant | Gracz % | AI % | Luka | Racja gracza | Zapas gracza | Szczęście gracza (pkt %) | Zaopatrz. (pkt %) |
|---|---|---|---|---|---|---|---|
| B baza | 5,46 | 14,37 | +8,92 | 1,36 | 44,7 | 0,49 | −2,01 |
| C bez bilansu z przepływu/klampu | 6,26 | 14,20 | +7,94 | 1,51 | 2,7 | 0,49 | −1,99 |
| D budynki AI | 6,25 | 13,10 | +6,85 | 1,66 | 45,6 | 0,71 | −2,45 |
| E (C+D) | 6,90 | 13,00 | +6,10 | 1,83 | 3,9 | 0,69 | −2,43 |
Odpowiedź na pkt 3 GOAL (ile z luki zamyka sama Racja jak u komputera): ok. +0,8 pkt % wzrostu gracza po tempie (wszystkie rozmiary), +1,4 pkt % przy miastach 2–4, +0,7 pkt % przy 5+; zamyka ok. 11 % luki. Zapas żywności gracza spada wtedy z 45 do 3. Racja gracza prawie się nie zmienia (1,36 → 1,51), bo nadal ogranicza ją produkcja jednego miasta, nie reguła.
Przy MAKSYMALNYM koszcie jednostek, ziarno 7, miasta 5+ (X-vs-Cw-ziarno7-wysoki-koszt-jednostek.md): baza: racja 0,50, wzrost −1,5 %/turę (miasto maleje), zapas imperium 99, koszt armii 16/turę; po włączeniu zapasów: racja 0,84, wzrost +0,8 %, zapas 4,8. To jest w grze obserwowany efekt „zapas leży nieużyty, bo gracz bilansuje z przepływu”.

## Bramka „nakarmione” (pkt 4)
Odsetek miast-tur NIEDOKARMIONYCH: gracz B 0/135 (0 %), C 0/125, D 0/143, E 0/143; AI B 7/7532 (0,1 %). Nie jest przyczyną różnicy.

## Tor pośredni premii AI (pkt 5): irygacja i budynki przy tej samej wielkości (B-rozbicie.md, B-budynki-AI.txt)
Ulepszenia pól w zasięgu 2 od miasta, na terenie własnego państwa: AI pop 2–4: 0,08 irygacji i 0,88 pola uprawy na miasto; pop 5+: 0,18 i 2,46; gracz: 0 i 0 (w całym przebiegu; kolejka budowy gracza pusta, brak robotników). Budynki AI przy pop 5+: Garncarnia 86 %, Spichlerz 84 %, Stolarnia 79 %, Pałac 75 %, Kamieniarski 64 %; przy pop 2–4: Spichlerz 30 %, Garncarnia 15 %. Produkcja żywności miasta: pop 5+ AI 63,5 vs gracz 33,3. Czy za to odpowiada premia produkcji AI z poziomu trudności (pośrednio przez Pracę → ulepszenia): NIE ZMIERZONO (wymaga przebiegu z wyłączoną premią AI; to temat GROWTHAI). Że gracz testowy niczego nie buduje, to artefakt testu, nie reguła.

## Szczęście: skąd bierze się +2,3 pkt % (B-szczescie.md, punkty, T5–40)
Kultura: gracz 6 / AI 16 (+10, zamierzone R-WEB-CULT-REL-AI-PLUS10-Q1); Religia 6 / 7,0–8,8; Zaopatrzenie obywateli (surowce) −1,0..+1,6 / +4,6..+6,4 (stan: gracz nie ma surowców); Budynki 0 / 2,7–8,5 (stan); Wysokie podatki −7,8 / −5,6 (NIEUSTALONE: w serii B nie ma żadnej akcji podniesienia podatku przez harness, a wartość −7,8 jest już od T6; różnica 2,2 punktu szczęścia, wkład ok. 0,47 punktu procentowego na turę; NIE wyjaśniać jako zachowania gracza); Wealth 0–0,5 / 0,5–1,8. Przy D/E (gracz z budynkami) różnica z budynków znika (E: Budynki gracz 5,0 vs AI 2,7–8,5), zostaje Kultura (+10) i Zaopatrzenie obywateli (+7).

## Werdykt dla każdej przyczyny (zamierzone / błąd gry / nieustalone, z dowodem)
1. Tempo wzrostu: zamierzone, wspólne; mnożnik ×1,5 tylko dla wartości dodatnich, więc powiększa lukę ze 5,9 do 8,9 pkt %, nie tworzy jej. Dowód: składniki paceDelta w zrzucie.
2. Administrator: NIE jest wejściem wzrostu (kod, r1).
3. Premia trudności gracza +1: zamierzone, na korzyść gracza (data: difficultyBonus normal = 1).
4. Premia cywilizacji: zamierzone; różnica 3,0 vs 2,16 wynika z wyboru Egiptu (+3) i średniej AI; nie jest błędem.
5. Kultura/religia komputera +10 pkt zadowolenia: ZAMIERZONE (R-WEB-CULT-REL-AI-PLUS10-Q1, 2026-11-27, osobne granice dla AI). Dowód: linia Kultura 16 vs 6 niezmiennie we wszystkich wariantach. Wkład ok. +1,5 pkt % po tempie.
6. Darmowe utrzymanie wojska AI do tury 40 (żywność, złoto, surowce) vs okno łaski gracza do tury 15: ZAMIERZONE (R-WEB-AI-FREE-UNIT-UPKEEP-40-TURNS-Q1, 2026-11-22). Dowód: koszt armii gracza 16 vs AI 0 przy wysokim koszcie jednostek; racja gracza 0,5; wzrost −1,5 %/turę (ziarno 7). Efekt kończy się u AI w turze 41. Skutek uboczny wart uwagi: przy maksymalnym koszcie jednostek gracz w 3 z 4 światów nie może zakończyć tury od T18–22 (skarbiec, utrzymanie jednostek).
7. Bilans racji gracza z przepływu, a nie z zapasu: ZAMIERZONE (reguła 2026-08-10; przełącznik „Korzystaj z zapasów” istnieje, domyślnie wyłączony). Wkład ok. 11 % luki (C vs B).
8. Zapas, produkcja żywności, Spichlerz, surowce obywateli, szczęście z budynków, ulepszenia pól: stan ekonomii gracza testowego (jedno miasto, nic nie buduje). Dowód przyczynowy tylko dla części: racja jak u komputera (wariant C) zamyka 0,98 punktu procentowego luki (11 %); budynki komputera (D) 2,07 punktu (23 %); razem C+D w wariancie E 2,82 punktu (32 %). Reszta, 6,10 punktu (68 %), jest NIEUSTALONE. Hipoteza do sprawdzenia (nie ustalenie): część tej reszty to efekt pasywnego gracza z jednym miastem; sprawdzi to pomiar gracza aktywnego (pkt 10).
9. Błąd gry: NIE ZNALEZIONO. Żaden składnik nie liczy się inaczej dla gracza i AI przy tych samych wejściach (ten sam wzór, te same parametry; różnią się wejścia i trzy zamierzone reguły wyżej).
10. Nieustalone: ile luki zostałoby przy graczu AKTYWNYM (budującym, z kilkoma miastami, z włączonym „Korzystaj z zapasów”). NIE ZMIERZONO; wymaga automatu gracza w harnessie.

## Wpływ Q95 (GROWTHAI, cand 7231e192a)
Baza a6529ed8 jest PRZED Q95 (7231e192a nie jest jej przodkiem). Premia trudności AI nie jest wejściem wzoru wzrostu (wejścia wzoru w zrzucie: trudnoscGracza = 0 dla AI). Q95 może zmienić obraz wyłącznie pośrednio (Praca → ulepszenia). Skutek: NIE ZMIERZONO.

## Pytania do właściciela (propozycje, NIE implementowano; przed pokazaniem przez turniej C-018)
UWAGA (obrona r3): sekcja poniżej jest NIEAKTUALNA. Zarzut Evaluatora 7 przyjęty. Poprawione pytania P1–P3 (zgodne z ZASADAMI ABC) są w 30-obrona-claude.md, sekcja „Pytania (poprawione, NIE zadane)”. Nie zadawać wersji z tej sekcji.
Język skutku dla gry; szczegóły techniczne w liniach „Szczegóły:”.
P1. Czy gracz ma domyślnie ustalać racje żywności z zapasów w magazynie tak jak komputer?
  C (Rekomendowane: najmniejsze ryzyko, bo skutek na aktywnym graczu NIE ZMIERZONO): wyłączone, ale gra ostrzega, gdy zapas leży nieużyty a miasto maleje. Za: gracz decyduje świadomie; przeciw: dodatkowy komunikat. Implementacja: komunikat w panelu (średnia). Testy: nowy test komunikatu.
  A: tak, domyślnie włączone. Gracz zobaczy szybszy wzrost miast (ok. +0,8 pkt % na turę w teście), ale magazyn żywności szybko spada do zera. Za: wyrównuje z komputerem, mniej nieużytego zapasu (w teście 99 żywności leżało, a miasto malało). Przeciw: gracz traci bufor na kryzys i wojsko; trzeba nauczyć gracza patrzeć na magazyn. Implementacja: zmiana wartości domyślnej przełącznika i zapisów (mała). Testy: testy automatu racji i domyślnych ustawień zapisu.
  B: nie, zostaje wyłączone (obecne). Za: bezpieczny bufor. Przeciw: miasto może rosnąć wolniej mimo pełnego magazynu. Implementacja: brak. Testy: bez zmian.
  Szczegóły: tryb requireFlowBalance i klamp maxSafe dla człowieka; przełącznik autoRationsStockpileOwners; pomiary C vs B, X vs Cw.
P2. Czy komputer ma nadal dostawać +10 punktów zadowolenia z kultury i religii względem gracza?
  A: zostaje (obecne). Komputer rośnie szybciej o ok. 1–1,5 pkt % na turę. B: zmniejszyć do +5 (część luki zamknięta). C: wyrównać (usunąć). Za C: uczciwy wyścig; przeciw: komputer słabszy, zmiana balansu całej gry. Implementacja: granice w danych zadowolenia AI (małe). Testy: testy kultury/religii AI (R-WEB-CULT-REL-AI-PLUS10).
  Szczegóły: society-params granice G_ai; kultReligLinePoints.
P3. Czy komputer ma przez pierwsze 40 tur nie płacić utrzymania wojska, skoro gracz płaci od tury 16?
  A: zostaje (obecne). B: gracz też nie płaci żywności za wojsko do tury 40. C: komputer płaci od tury 16 jak gracz. Skutek dla gracza z dużą armią i wysokim kosztem jednostek: miasto przestaje maleć (A→B/C), a skarbiec przestaje blokować koniec tury. Implementacja: okno łaski gracza / okno AI w danych (małe). Testy: testy okna darmowego utrzymania AI i łaski gracza.
  Szczegóły: ai-free-unit-upkeep.ts, utrzymanie_gracza_okno_laski_tury.

## TESTY
Testów jednostkowych gry nie uruchamiano (brak zmian kodu gry). Wyniki pomiarów z surowego wyjścia (nie z pamięci):
- B: 4 ziarna × 40 tur, 135 obserwacji gracza, 7532 AI (B-rozbicie.md, BCDE-porownanie.md).
- C: gracz 125 / AI 7542; D: 143 / 7524; E: 143 / 7524 (BCDE-porownanie.md); Cw (ziarno 7, wysoki koszt): 36 / 2213.
- X (wysoki koszt, 4 ziarna, do T18–22 w 3 ziarnach, T40 w ziarnie 7): X-wysoki-rozbicie.md.
- Gracz utracił jedyne miasto przed T40 w ziarnach 42 (B: T37; C: T32; D i E: T40) i 123 (B: T36; C: T31); obserwacje po utracie pomijane. Przyczyna NIEUSTALONE (patrz UWAGI-DLA-ORKIESTRATORA, kandydat do osobnego tematu; wprowadza selekcję obserwacji pop 5+).
- Efektywna liczba niezależnych trajektorii gracza = 4 (jedno miasto na ziarno): wiarygodność ilościowa ograniczona; ten sam kierunek we wszystkich czterech seriach.

## ZMIANY/COMMIT
Tylko allowlista: runs/R-WEB-GROWTH-SAME-SIZE-CITY-PLAYER-VS-AI-CAUSE-DIAG-Q1/** (10-operator-claude.md, pomiary/e3-r3/narzedzia/*, pomiary/e3-r3/surowe/*.gz, pomiary/e3-r3/wyniki/*). Zero zmian w gra/, gra-robocza/, WERSJE.md, rust-port/. Commit danych 1ba56e5a6, commit raportu: SHA w polu sha wyniku.

## BLOKADY
1. Maksimum kosztu jednostek niewykonalne w pełnej matrycy (skarbiec blokuje koniec tury od T18–22 w 3 z 4 ziaren); seria główna „normalny”; ziarno 7 przy „wysoki” kompletne. Wpływ opisany wyżej.
2. Gracz testowy pasywny (jedno miasto, nic nie buduje); D/E dokładają tylko 4 budynki i skarbiec do 500 (to też odstępstwo od realnej gry: darmowe budynki, nieograniczone złoto); aktywny gracz NIE ZMIERZONO.
3. Efektywne n = 4 trajektorie; różnice wariantów (B/C/D/E) mają rozkład rozmiarów miasta gracza inny w każdym wariancie, ważony osobno; porównania wariantów to kierunek, nie istotność.
4. Pomiary tylko Normalna (wymóg GOAL); inne poziomy trudności i inne cywilizacje gracza NIE ZMIERZONO.
5. Wpływ premii produkcji AI (tor pośredni) NIE ZMIERZONO.
6. Seria X (wysoki koszt) powstała z wcześniejszej wersji zrzutu bez rozbicia Szczęścia na linie; pozostałe serie je mają.
7. Metadane surowych JSON: pole settings.wzrostLudnosciPace = „normalny” jest etykietą argumentu --pace z run3.cjs, a NIE wartością faktyczną. Faktycznie tempo wzrostu to „wysoki” (×1,5), bo patch-extra.py wpisuje je na stałe (sprawdzone: total/paceBaseTotal = 1,5). Wszystkie tabele liczone są przy tempie ×1,5, czyli zgodnie z opisem w raporcie. Nazwy plików „-normalny” odnoszą się do kosztu jednostek.

## RUNDY
3/5. r1 BLOCK, r2 FAIL (FC), r3: E3 wykonany w grze na kopii (4 warianty × 4 ziarna × 40 tur + 2 serie przy wysokim koszcie jednostek).

## NASTĘPNY KROK
Evaluator → Obrona → Final Control. Następne tematy po decyzji orkiestratora: (1) pomiar gracza AKTYWNEGO (automat budowy/ulepszeń dla gracza w harnessie, 2–3 miasta, „Korzystaj z zapasów” włączone) żeby ustalić, ile z luki zostaje w realnej grze; (2) po odpowiedzi właściciela na P1–P3 ewentualna zmiana wartości domyślnych/danych.

## UWAGI-DLA-ORKIESTRATORA
- Kandydat gry (nie moje zlecenie): przy maksymalnym koszcie jednostek i Normalnej trudności gracz bez zmiany ustawień nie może zakończyć tury od T18–22 w 3 z 4 światów (skarbiec, utrzymanie jednostek; także złota). Warto jako osobny temat (R-WEB-*), gdy chodzi o koszt jednostek „wysoki”.
- Kandydat: przy wysokim koszcie jednostek miasto gracza 5+ może MALEĆ (−1,5 %/turę) przy 99 żywności w magazynie (bilans z przepływu + żywność za wojsko; AI darmowe do T40) — zamierzone wg kodu, ale skutek wygląda na paradoks; pytanie P1/P3.
- Zadanie #406 (cityPanel liczy surowy civKey bez neutralizacji Q52): dane z silnika (nie panel) użyto w tej analizie, więc nie dotyczy wyniku.
- Kandydat gry (nie moje zlecenie, zarzut Evaluatora 5): gracz traci jedyne miasto przed T40 w 2 z 4 ziaren przy zdrowej racji i bez blokady skarbca (B: 42 w T37, 123 w T36). Przyczyna NIEUSTALONE; warto osobny temat diagnostyczny, bo wpływa na to, kogo mierzymy jako „gracza z miastem”.
- /tmp scratchpad: ok. 1,7 GB (dist-*, out-*); po zakończeniu rundy do sprzątnięcia przez orkiestratora; pozostały osierocone procesy chromium z wcześniejszych przebiegów (bez wpływu).
- 00-dispatch-DODATEK-claude.md nie istnieje na gałęzi; wykonano wg dopisku RUNDA 3 w 00-dispatch.md.

DEPLOY/PUSH: NIE WYKONANO
