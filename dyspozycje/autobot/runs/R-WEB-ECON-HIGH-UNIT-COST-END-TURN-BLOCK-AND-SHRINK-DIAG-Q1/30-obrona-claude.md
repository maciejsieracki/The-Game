# R-WEB-ECON-HIGH-UNIT-COST-END-TURN-BLOCK-AND-SHRINK-DIAG-Q1 — obrona Operatora (runda 3/5, odpowiedź na zarzuty 1–9 z FC r2)

STATUS: PASS-WITH-NOTES (wszystkie 9 zarzutów rozstrzygnięte: 8 PRZYJĘTE (poprawione pomiarem albo zawężone), 1 PRZYJĘTE w części — premisa „miasto maleje” ODRZUCONA z dowodem; otwarte luki w BLOKADY)
DOMAIN: GAME (diagnoza + pomiar na kopii poza repo; BEZ zmian kodu gry)
TEMAT: R-WEB-ECON-HIGH-UNIT-COST-END-TURN-BLOCK-AND-SHRINK-DIAG-Q1
GOAL: ustalić, czy blokada „Zakończ turę” przy koszcie jednostek „wysoki” oraz kurczenie się miasta 5+ przy zapasie żywności to błąd gry, zamierzony skutek, czy artefakt harnessu.
BAZA: kandydat 80b43ba48e3399539393901b5a147266a82b5cc0 (origin/main 032cc1cc5). Obrona na 8ecd1c7ad (pomiar r2) → ta runda dodaje pomiar r3 i odpowiedzi.

## Streszczenie skutku dla gracza (bez nazw funkcji)

- Gracz z jednym miastem (Memfis, Egipt, Normalna, mapa mała), który ma na starcie Zwiadowcę i Wojownika, przy koszcie armii „wysoki” płaci za Wojownika 16 złota i 16 żywności na turę (przy „normalny”: 8 i 8). Zwiadowca nic nie kosztuje.
- Przy „wysoki” skarbiec schodzi poniżej zera w 18.–22. turze w 3 z 4 zbadanych światów (ziarna 4242, 42, 123). Gra pokazuje komunikat: maksymalny podatek nie wystarcza, zmniejsz wydatki (rozwiąż jednostki). Rozwiązanie Wojownika daje +16 złota na turę, czyli więcej niż brakowało (1–13). Harness tej opcji nie wybiera, więc w pomiarze tura się nie zamyka. Czy po rozwiązaniu tura przechodzi w grze: NIE ZMIERZONO (opisane niżej).
- Przy „normalny” żaden z 4 światów nie ma blokady, ale wojownik znika z mapy w turze 22–30 w 3 z 4 światów (przyczyna NIE ZBADANA, patrz BLOKADY).
- Miasto (ziarno 7, 5 mieszkańców) przy „wysoki” przechodzi w ujemny wzrost (−2 % na turę) od 17. tury, bo automat racji schodzi z 1,0 do 0,5, żeby żywność z produkcji miasta wystarczyła na wojownika. Zapas magazynu rośnie (36 → 174) i NIE jest używany, bo opcja „Korzystaj z zapasów” jest wyłączona. Liczba mieszkańców w 40 turach nie spadła (5 → 5). Przy „normalny” to samo miasto rośnie dalej (+3 %, potem 0 %).

## Odpowiedzi na zarzuty (1–9)

Zarzut 1 — skład wojska i koszt per rodzaj: PRZYJĘTE i zmierzone.
- Skład na starcie (z doStartGame przez harness, pole `startUnits` w każdym JSON): Zwiadowca ×1, Wojownik ×1, we wszystkich 8 seriach.
- Koszt per rodzaj (dziennik jednostek gracza, `unitLog`, liczony tą samą funkcją co silnik): Zwiadowca 0 złota / 0 żywności; Wojownik 16/16 przy „wysoki”, 8/8 przy „normalny”. Płatność zaczyna się od 17. tury (tury 2–16: 0).
- Źródło: `pomiary/surowe-r3/wyniki-R3-B-*-seed*.json.gz` (pole `perTurn[].unitLog`).

Zarzut 2 — tabela bilansu T15–T22: PRZYJĘTE; zmierzona część miasta i żywności, złoto tylko z komunikatów gry.
Miasto (ziarno 7, Memfis, 5 mieszkańców od T16; pole `dump.cities[].row`, `dump.owners`):

| tura | wysoki: racja / produkcja / koszt racji / bilans / wojsko (żywn.) / wzrost / zapas | normalny: racja / produkcja / koszt racji / bilans / wojsko (żywn.) / wzrost / zapas |
|---|---|---|
| T15 | 1,5 / 27 / 24 / 3 / 0 / +9 % / 27 | 1,5 / 27 / 24 / 3 / 0 / +9 % / 27 |
| T16 | 1,5 / 27 / 24 / 3 / 0 / +7,5 % / 30 | 1,5 / 27 / 24 / 3 / 0 / +7,5 % / 30 |
| T17 | 0,5 / 32 / 10 / 22 / 16 / −2 % / 36 | 1,0 / 32 / 20 / 12 / 8 / +3 % / 34 |
| T18–T22 | 0,5 / 32 / 10 / 22 / 16 / −2 % / 42→66 | 1,0 / 32 / 20 / 12 / 8 / +3 % / 38→54 |

Złoto (skarbiec, podatek, dochód): pól w zrzucie NIE MA — NIE ZMIERZONO w tabeli. Wartości z komunikatów blokady gry (z pola `stalls[].ctx`):

| ziarno, koszt | tura blokady | brak złota po turze | podatek: wzrost (ustawienie) | rozwiązanie Wojownika |
|---|---|---|---|---|
| 4242, wysoki | 18 | 13 | +6 (max) | +16 |
| 42, wysoki | 21 | 8 | +9 (do 90 %) | +16 |
| 123, wysoki | 21 | 8 | +9 (do 90 %) | +16 |
| 7, wysoki | 21 | 1 | +13 (do 80 %) | +16 |

Zarzut 3 — pomiar z domyślnym składem: PRZYJĘTE (zawężone do dowodu).
- Harness NIE dodaje jednostek: `run3.cjs` nie zawiera kodu dodającego wojsko (jedyny parametr `--give` dotyczy budynków i był pusty). Skład gracza = skład startowy z `doStartGame` (Zwiadowca + Wojownik), potwierdzony w `startUnits` każdej serii. Zatem wszystkie serie r2 i r3 były już z domyślnym składem; osobna seria „bez zmian" jest zbędna.
- Nie-domyślne są tylko ustawienia testowe z zasady testowania (racja 6, praca 100 %, kultura i barbarzyńcy „trudny", tempo wzrostu x1,5, koszt „wysoki" w serii głównej).

Zarzut 4 — mechanizm racji 0,5 przy dodatnim przepływie: PRZYJĘTE i ROZSTRZYGNIĘTE z kodu i liczb.
- Kod (`gra/src/game/empire-food.ts`): `resolveEqualGrowthRationPlan` (l. 614–700) przechodzi poziomy racji od najwyższego w dół i wybiera pierwszy, przy którym (a) wszyscy są nakarmieni i (b) `isRationBalanceTargetMet` (l. 777–786). Dla gracza przy wyłączonej opcji zapasów (`requireFlowBalance = true`, l. 1024) warunek (b) to: nadwyżka miast − koszt armii ≥ 0. Zapas magazynu w tym warunku nie występuje.
- Liczby, sprawdzone arytmetycznie na zrzutach tury:
  - ziarno 7, „wysoki", T17: racja 1,0 kosztowałaby 20 (bilans 12); 12 − wojsko 16 = −4 < 0 → odrzucone. Racja 0,5: 22 − 16 = 6 ≥ 0 → wybrane. Zgadza się z pomiarem (racja 0,5).
  - ziarno 7, „normalny", T17: racja 1,5 kosztowałaby 30 (bilans 2); 2 − 8 < 0 → odrzucone. Racja 1,0: 12 − 8 = 4 ≥ 0 → wybrane. Zgadza się (racja 1,0).
  - ziarno 4242, „normalny", T17: racja 1,0 kosztowałaby 12 (bilans 3); 15 − 12 − 8 < 0 → odrzucone; racja 0,5: 15 − 6 − 8 = 1 ≥ 0 → wybrane. Zgadza się (racja 0,5).
- Wniosek: mechanizm to zamierzona reguła „automat racji nie może zadłużyć miasta w bieżącej turze" (komentarz w kodzie: R-AUTO-WYZYWIENIE-CEL-BILANS-NIEUJEMNY, zachowany celowo). Bilans „+22" w zrzucie to przepływ PRZED kosztem armii; nie jest to przepływ, który automat sprawdza.

Zarzut 5 — scenariusz „99 żywności w magazynie": PRZYJĘTE (premisa skorygowana) i ODRZUCONE w części „miasto maleje".
- Zapas imperium nie wynosił 99 jako stan ustalony: ziarno 7 „wysoki" 36 (T17) → 66 (T22) → 84 (T25) → 174 (T40). Wartość 99 pojawia się około T27–T28. Nie odtwarzano scenariusza z zapasem 99 jako warunku startowego.
- Zapas nie zmienia decyzji o racji, bo flaga zapasów jest wyłączona (`stockpileOpt: false` w każdym zrzucie). Racja 0,5 utrzymuje się przy zapasie 36 i przy 174 — to dowód, że zapas nie jest czynnikiem.
- „Miasto maleje": NIE potwierdzone. Ziarno 7, „wysoki": 5 mieszkańców w T16 i T40. Potwierdzone jest: wzrost ujemny (−2 % na turę, ułamkowo), bez spadku liczby mieszkańców w 40 turach.

Zarzut 6 — werdykt 3a „zamierzone" bez pomiaru rozwiązania jednostek: PRZYJĘTE (werdykt obniżony do „zamierzone wg kodu, z artefaktem harnessu w części").
- Pomiar: harness nie wybiera rozwiązania jednostek ani podatku poza automatycznym `tax-raise` (akcja w zrzucie, ziarno 42 T21: „Zwiększ podatek do 90%"). Blokada trwa do limitu ponowień (12–13).
- Dowód arytmetyczny z komunikatu gry: dźwignia „rozwiąż jednostki" = +16 złota/turę; brak złota po turze wynosi 1–13 we wszystkich czterech przypadkach. Zatem rozwiązanie Wojownika pokrywa deficyt.
- NIE ZMIERZONO: czy po rozwiązaniu tura przechodzi w grze (nie wykonano akcji rozwiązania w harnessie). Do zrobienia osobnym tematem (dodanie wyboru dźwigni w harnessie).
- Pytanie 3b (racja 0,5): ustalone — patrz zarzut 4. Pytanie „czy dotyczy gracza z domyślnym składem": TAK (ziarno 7, skład domyślny).

Zarzut 7 — niespójność opisu wariantu C: PRZYJĘTE i zawężone.
- Wariant C (kontrola: bez klampu racji i bez bilansu z przepływu) w ziarnie 7, „wysoki": T17–T35 wynik IDENTYCZNY do bazy (racja 0,5, wzrost −2 %, zapas wyczerpany do 7–9, bo C pozwala używać zapasu).
- Od T36 C się różni: pop 6, racja naprzemiennie 1,0 i 0,5, wzrost +1,5 % / −3 %, zapas 3–9. Tak jest w r2 (T40: pop 6, racja 1,0, +1,5 %) i w tym przebiegu (T40 pop 6, racja 1, +1,5 %).
- Wniosek zawężony: „klamp racji nie zmienia wyniku" dotyczy T17–T35. Po T36, gdy zapas się wyczerpuje, C jest inny. Plik: `pomiary/surowe-r3/wyniki-R3-C-wysoki-seed7.json.gz`..

Zarzut 8 — pytania do właściciela: PRZYJĘTE (pytanie A przepisane, pytanie B przepisane i uzgodnione z pomiarem). Patrz rozdział „Pytania do właściciela (wersja r3)".

Zarzut 9 — status BLOCK: PRZYJĘTE. Ta runda wykonuje wszystkie zadania r2 (1a–1c, 2, 3, 4, 5) z zapisanym pomiarem i commitem.

## Pomiar r3 (kopia poza repo; baza 80b43ba)

- Łańcuch poprawek: `egypt-growth-audit-patch.cjs` → `patch-dump.py` → `patch-extra.py` → `patch-unitlog.py` (NOWY, dziennik jednostek) → snapshot → `vite build` (wariant B). Wariant C: `patch-ctrl.py` na snapshot. Odtworzenie: `pomiary/narzedzia/ODTWORZENIE-R3.txt`.
- Ustawienia (zasada testowania, maksimum): racja 6, praca na ulepszenia 100 %, kultura/religia i barbarzyńcy „trudny", tempo wzrostu x1,5, Normalna. Koszt jednostek: „wysoki" (seria główna) i „normalny" (porównanie).
- Serie: ziarna 42, 4242, 123, 7 × „wysoki" i „normalny", 40 tur lub do blokady; plus wariant C ziarno 7 „wysoki". Surowe JSON i logi: `pomiary/surowe-r3/` (18 plików: 8 serii B + seria C ziarno 7, każda w JSON.gz i logu). Analiza: `pomiary/narzedzia/analiza-r3.py`.
- Blokady zakończyły serie: 4242 wysoki T18; 42 wysoki T22; 123 wysoki T22; 7 wysoki przeszedł 40 tur (blokada w T21 zamknięta podatkiem 80 %); „normalny": wszystkie 4 serie przeszły 40 tur bez blokady (0 zdarzeń blokady); w 3 z 4 wojownik znika w T22–T30, patrz BLOKADY.

## Pytania do właściciela (wersja r3, do turnieju C-018 — NIE ZADANE)

Pytanie A — ostrzeżenie przed blokadą końca tury przy dużej armii (ID: R-WEB-ECON-HIGH-UNIT-COST-END-TURN-BLOCK-AND-SHRINK-DIAG-Q1, pytanie A).
Sytuacja: przy najwyższym koszcie armii gracz z jednym miastem w 3 z 4 zbadanych światów nie może zakończyć tury około 18.–22. tury. Skarbiec schodzi poniżej zera, a gra żąda rozwiązania części armii.
Cel: ustalić, czy gracz ma dostać ostrzeżenie zanim blokada się pojawi.
A) Ostrzeżenie kilka tur wcześniej, z podaniem, ile tur zostało i ile jednostek trzeba rozwiązać. Za: gracz nie zostaje zaskoczony. Za: nie zmienia obliczeń końca tury. Przeciw: nowy komunikat w panelu, także w grach, gdzie zapas jest wystarczający. Przeciw: trzeba dobrać, z ilu tur wyprzedzeniem ostrzegać.
  Konsekwencja implementacyjna: nowy warunek prognozy skarbca kilka tur w przód i tekst w panelu końca tury (średnio: jedna prognoza i jeden tekst).
  Konsekwencja testowa: nowe testy progu ostrzeżenia; testy blokady bez zmian.
B) Blokada bez zmian: komunikat już podaje, ile brakuje i które dźwignie pomogą. Za: spójne z zasadą, że skarbiec nie schodzi poniżej zera. Za: brak zmian w grze. Przeciw: gracz może dostać blokadę przy pierwszym problemie bez wcześniejszej zapowiedzi. Przeciw: komunikat nie mówi wprost, że jeden Wojownik kosztuje 16 złota na turę.
  Konsekwencja implementacyjna: brak zmian kodu.
  Konsekwencja testowa: bez zmian.
C) Wojsko gracza nie kosztuje złota do 40. tury (tak jak u komputera). Za: wyrównanie startu z AI. Za: brak blokady w pierwszych 40 turach. Przeciw: zmiana ekonomii gracza we wszystkich partiach. Przeciw: wymaga osobnej decyzji o darmowym utrzymaniu dla gracza (to samo pytanie co P3 z GROWTHDIAG).
  Konsekwencja implementacyjna: zmiana kosztu utrzymania jednostek gracza w silniku ekonomii (średnio).
  Konsekwencja testowa: zmiana oczekiwań testów ekonomii gracza.
Rekomendacja: B (Rekomendowane) — gra już podaje przyczynę i dźwignie; ostrzeżenie (A) można dołożyć później.
Szczegóły (nie dla właściciela): `decideEndTurnGate`, `nnsGateForPlayer`, dziennik `unitLog`, `pomiary/surowe-r3/`.

Pytanie B — duże miasto przy zapasie żywności rośnie ujemnie (ID: R-WEB-ECON-HIGH-UNIT-COST-END-TURN-BLOCK-AND-SHRINK-DIAG-Q1, pytanie B).
Sytuacja: miasto z 5 mieszkańcami przy zapasie żywności w magazynie 36–174 przestaje rosnąć i rośnie ujemnie (−2 % na turę). Powód: wojownik zjada żywność z produkcji miasta, a automat obniża racje z 1,0 do 0,5, żeby bilans miasta nie został ujemny. Zapas nie jest używany, bo opcja „Korzystaj z zapasów" jest wyłączona. Liczba mieszkańców w 40 turach nie spadła.
Cel: ustalić, czy automat racji ma domyślnie korzystać z zapasów, gdy produkcja nie wystarcza po wojsku.
A) Bez zmian: opcja zostaje wyłączona domyślnie. Za: gracz decyduje o zapasie. Za: brak zmian. Przeciw: miasto rośnie wolniej przez wiele tur przy pełnym magazynie. Przeciw: gracz może nie wiedzieć, że opcja istnieje.
  Konsekwencja implementacyjna: brak zmian kodu.
  Konsekwencja testowa: brak zmian.
B) Opcja domyślnie włączona: automat może zjeść zapas, żeby utrzymać racje 1,0. Za: miasto nie rośnie ujemnie przy zapasie. Za: magazyn nie leży bezczynnie. Przeciw: zapas znika szybciej w grach bez planu. Przeciw: zmienia zachowanie we wszystkich nowych partiach.
  Konsekwencja implementacyjna: zmiana wartości domyślnej opcji przy starcie partii (mało). Do sprawdzenia: czy wczytanie zapisu też ją ustawia — NIE ZWERYFIKOWANO.
  Konsekwencja testowa: testy domyślnego ustawienia i zapisu.
C) Miasto przy dodatnim zapasie żywności nie rośnie ujemnie, nawet przy niskiej racji. Za: prosta reguła. Za: nie zależy od wyboru gracza. Przeciw: zmienia wzrost wszystkich miast. Przeciw: wymaga przeprojektowania logiki wzrostu.
  Konsekwencja implementacyjna: duża zmiana w mechanice wzrostu.
  Konsekwencja testowa: przepisanie testów wzrostu i bilansu żywności.
Rekomendacja: A (Rekomendowane) — gracz zachowuje sterowanie; B, jeśli właściciel chce, by zapas był domyślnie używany.
Szczegóły (nie dla właściciela): `autoBalanceRationsToSolvency`, `resolveEqualGrowthRationPlan`, flaga `requireFlowBalance`, `stockpileOpt`, serie 7 wysoki/normalny.

Uwaga: pytanie B jest gotowe do turnieju (mechanizm ustalony zarzutem 4). Pytanie A wymaga turnieju; nie zadawać przed nim.

## Wyniki bramek
- Bramki gry: NIE URUCHAMIANO (brak zmian kodu gry; allowlista: tylko `runs/<ID>/**`).
- Pomiar: WYKONANO na kopii, 8 serii B + 1 przebieg C (9 przebiegów), surowe wyniki w `pomiary/surowe-r3/`.

## BLOKADY / NIE ZMIERZONO
- Efekt rozwiązania Wojownika na przejście tury w grze: NIE ZMIERZONO (harness nie wybiera dźwigni).
- Przyczyna zniknięcia wojownika przy „normalny" (ziarno 4242 w T22; 42 i 123 w T30): NIE ZBADANO. Brak wpisu w logu, brak `errors`. Możliwe: bitwa z barbarzyńcą (poziom „trudny") albo automatyczne rozwiązanie — do sprawdzenia osobnym tematem. Wpływa na tabelę po tej turze (koszt 0).
- Złoto (skarbiec i dochód netto) w każdej turze: NIE ZMIERZONO w zrzucie; podane tylko wartości z komunikatów blokady (tabela zarzutu 2).
- Zapas „99" jako stan startowy: NIE ODTWORZONO (premisa skorygowana, zarzut 5).
- Mechanizm dla ziarna 7 w T36–T40 (wariant C, racja naprzemiennie): NIE ZBADANO dalej — poza zakresem pytania.
- Poziom „Trudny" gry: NIE MIERZONO (wymóg GOAL: Normalna).
- Koszt „niski" jednostek: NIE MIERZONO (poza GOAL).
- Docstring `decideEndTurnGate` (`gra/src/game/no-negative-stocks.ts` l. 461–466) niezgodny z logiką (l. 503–540) — uwaga dla orkiestratora, bez zmiany kodu (zakaz zmian `gra/`).
- Pliki: surowe r3 w `pomiary/surowe-r3/` (8 serii B + seria C ziarno 7); narzędzia w `pomiary/narzedzia/` (run3.cjs zaktualizowany o `startUnits` i `unitLog`, patch-unitlog.py, analiza-r3.py, ODTWORZENIE-R3.txt).

## UWAGI-DLA-ORKIESTRATORA
- Zniknięcie jednostek gracza w serii „normalny" (3 z 4 ziaren, tury 22–30) jest anomalią niewyjaśnioną. Warto osobnego tematu diagnostycznego zanim wyniki „normalny" po T22 zostaną użyte w decyzjach.
- Harness nie wybiera rozwiązania jednostek; przy zmianach pomiarów blokad trzeba dodać wybór dźwigni (osobny temat).
- Dwa pytania są przygotowane w wersji niegotowej do turnieju: A (wymaga turnieju C-018), B (gotowe po zarzucie 4).

## RUNDY
3/5 (obrona zarzutów r2 + pomiar r3 w tej samej rundzie).

## NASTĘPNY KROK
Evaluator (Sonnet) i Final Control: weryfikacja tabel i liczb z `pomiary/surowe-r3/` oraz arytmetyki zarzutu 4; potem turniej C-018 dla pytań A i B.

## DEPLOY/PUSH: NIE WYKONANO
