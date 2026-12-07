# R-WEB-ECON-HIGH-UNIT-COST-END-TURN-BLOCK-AND-SHRINK-DIAG-Q1 — Final Control (runda 3/5)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (diagnoza i pomiar na kopii poza repo; zero zmian kodu gry)
TEMAT: R-WEB-ECON-HIGH-UNIT-COST-END-TURN-BLOCK-AND-SHRINK-DIAG-Q1
GOAL: ustalić, czy blokada „Zakończ turę” przy koszcie jednostek „wysoki” i kurczenie się miasta 5+ to błąd gry, zamierzony skutek czy artefakt harnessu.
ZMIANY/COMMIT: kandydat c6fd05575ecfc55d19d9d24053fe52bc699dc88a; baza 80b43ba48e3399539393901b5a147266a82b5cc0 jest jego przodkiem (git merge-base --is-ancestor: TAK). `git diff --name-only` baza..kandydat: wyłącznie dyspozycje/autobot/runs/<ID>/** (raporty, pomiary/surowe*, pomiary/narzedzia). Brak plików poza allowlistą, brak zmian w gra/. Ten raport: jedyny plik tego commita.
TESTY: bramki gry (tsc, 5 bramek referencyjnych) NIE URUCHAMIANE — diff nie dotyka gra/, więc wynik bramek jest tożsamy z bazą; nie ma czego weryfikować. Zweryfikowano niezależnie z surowych JSON.gz (pomiary/surowe-r3/) i z kodu:
- startUnits w 8 seriach + serii C = Zwiadowca + Wojownik (id diffbonus_*, czyli start z gry, harness nie dodaje wojska). unitLog: Wojownik 16 zł/16 żyw. przy „wysoki”, 8/8 przy „normalny”, Zwiadowca 0/0 (T17, T22 — zgodne z raportem).
- Blokady: wysoki s4242 (18 tur, 12 ponowień), s42 i s123 (22 tury, 13), s7 (40 tur, 3 zdarzenia); normalny: 40 tur, 0 blokad. Komunikat gry z s7 T21: „po zakończeniu tury zabraknie 1; podatek +13; rozwiązanie jednostek +16” — zgodne z tabelą obrony.
- Racja s7 wysoki: T16 1,5, T17 0,5 (zrzut miasta), wzrostUlamkowy 0,065 → −0,31 (T22) → −1,66 (T40), populacja 5 w T16 i T40, magazynZywnosci miasta 0.
- Kod: empire-food.ts l. 777–786 (isRationBalanceTargetMet: przy requireFlowBalance warunek nadwyżka − kosztArmii ≥ 0, zapas nieuwzględniany) i l. 1024 (requireFlowBalance = gracz i brak allowStockpile) — potwierdza mechanizm racji 0,5 oraz arytmetykę zarzutu 4.
OCENA ZARZUTÓW EVALUATORA (bez etykiet ról):
1 (skład/koszt per rodzaj): ODDAL — pomiar wykonany (unitLog), potwierdzony.
2 (tabela bilansu): ODDAL w części — tabela żywności z miasta jest, a złoto tylko z komunikatów blokady (brak pól w zrzucie); luka uczciwie oznaczona NIE ZMIERZONO, nie wpływa na werdykt.
3 (skład domyślny): ODDAL — startUnits dowodzi, że wszystkie serie miały skład domyślny.
4 (mechanizm racji 0,5): ODDAL — rozstrzygnięty kodem i arytmetyką.
5 (zapas 99): ODDAL — premisa skorygowana (zapas 36→174, populacja 5→5); sformułowanie „maleje” obalone dla ludności, wzrost ujemny potwierdzony.
6 (werdykt 3a/3b): ODDAL z uwagą — „zamierzone wg kodu” dla blokady; efekt rozwiązania jednostek na przejście tury NIE ZMIERZONO (dźwignia +16 ≥ deficyt 1–13 wynika z komunikatu gry). Racja 0,5 ustalona (nie „nieustalone”).
7 (wariant C): ODDAL — zawężone do T17–T35.
8 (pytania): ODDAL — przepisane w języku skutku; pytanie A wymaga turnieju C-018; „od 14. tury” usunięte (ostrzeżenie kilka tur wcześniej). Pytanie B gotowe do turnieju; zob. uwaga o frazie „rośnie ujemnie” niżej.
9 (BLOCK r2): ODDAL — r3 wykonała zadania, praca zacommitowana.
Żaden zarzut nie wymaga NAPRAW (FAIL).
BLOKADY / NIE ZMIERZONO: (1) efekt rozwiązania jednostek na odblokowanie tury w grze; (2) złoto/podatek per tura (brak pól w zrzucie); (3) przyczyna zniknięcia Wojownika w 3 z 4 serii „normalny” (T22/T30); (4) docstring decideEndTurnGate niezgodny z logiką (uwaga, bez zmiany gry); (5) poziom „Trudny”, koszt „niski” — poza GOAL. Poziom maksymalny wg ZASADY TESTOWANIA: koszt „wysoki”, racja 6, praca 100%, kultura i barbarzyńcy „trudny”, tempo x1,5; trudność Normalna wymagana przez GOAL.
WERDYKT TEMATU: blokada = zamierzona reguła skarbca (artefakt pasywnego gracza testowego w części: pusta kolejka budowy, brak rozwiązywania jednostek); racja 0,5 = zamierzona reguła „nie zadłużaj miasta w bieżącej turze” przy wyłączonym korzystaniu z zapasów. Brak błędu gry wykazanego.
RUNDY: 3/5; ostatni werdykt FC: PASS-WITH-NOTES
UWAGI-DLA-ORKIESTRATORA:
- Przy pytaniu B uwaga redakcyjna: wzrostUlamkowy w s7 spada do −1,66 w T40 przy populacji 5 (nie widać jeszcze utraty mieszkańca w 40 turach); w pytaniu mówić „przestaje rosnąć i kumuluje ujemny wzrost”, nie „maleje”. Opcja C pytania B nadal nie jest sprawdzona w wariancie C po T36.
- Pytania A i B: przez turniej C-018 przed pokazaniem właścicielowi; rekomendacje Operatora (B / A) do oceny Sędziego.
- Kandydaci osobnych tematów: anomalia znikania Wojownika w serii „normalny”; harness bez wyboru dźwigni „rozwiąż jednostki”; docstring decideEndTurnGate (no-negative-stocks.ts l. 461–466 vs 503–540).
- Integracja: tylko dokumentacja (runs/<ID>/**), bez wpływu na grę; deploy niepotrzebny.
NASTĘPNY KROK: orkiestrator — integracja dokumentacji, turniej C-018 dla pytań A i B, rejestr.
DEPLOY/PUSH: NIE WYKONANO
