STATUS: PASS-WITH-NOTES
DOMAIN: GAME (diagnoza; zero zmian w gra/; zmieniony tylko ten raport)
TEMAT: R-WEB-DIAG-LASTCITY2-PLAYER-CITY-TO-REBELS-T36-Q1
GOAL: ustalić przyczynę przejścia jedynego miasta gracza (Memfis) do rebeliantów (-99) i rozstrzygnąć A (zamierzona reguła), B (artefakt harnessu), C (błąd gry). Obrona r3 odpowiada na zarzuty 1–9 Evaluatora (commit 0d0a77977) i koryguje raport 10-operator-claude.md.
ZMIANY/COMMIT: tylko dyspozycje/autobot/runs/R-WEB-DIAG-LASTCITY2-PLAYER-CITY-TO-REBELS-T36-Q1/30-obrona-claude.md. Kod gry nietknięty (baza 57e4e0a34 = raport operatora r3). SHA: w polu sha odpowiedzi.
TESTY/POMIARY: w tej obronie nie uruchamiano nowych przebiegów gry. Sprawdzono surowe dane (zcat, JSON, liczby z wyjścia skryptów, nie z pamięci):
- pomiary-r3/surowe: 16 plików, zawartość zgodna z tabele-skrot.md (maxGrace=0 we wszystkich seriach hard).
- K0bT s4242 i K0bT s7: liczba jednostek gracza w perTurn.units = 2 na każdej turze (T1–T40; s4242 pełne 40 tur, s7 potwierdzone do T37 w wyjściu, summarize garrLast=2 dla wszystkich serii K0bT).
- unitLog: 0 wpisów na wszystkich turach w czterech seriach K0bT (s123, s42, s7, s4242); pbLoss: 0.
- humanCities (city0) w serii hard: pole revoltWarning = false/null we wszystkich turach; revoltGraceRemaining = null. Rekord "revoltWarning=true" w plikach hard dotyczy miast AI (np. Banawali, oldOwner 41), nie miasta gracza.
- pomiary-r2/surowe K0b s123 normal (pełne 40 tur): city0 pop 5 od T34, porPct 15,7 (T34) → 9,4 (T35); revoltWarning=true i revoltGraceRemaining 3,2,1,0 w T35–T38; transfer do -99 (owner event) w T39 (ścieżka transferCityToRebelFactionWithLedger).
- miasto startowe (dump cities, ownerId 0) w seriach hard K0bT: s123 (51,48), s42 (90,24), s7 (48,42), s4242 (61,38).
- pop/porPct city0 w T30 (hard, pasywny vs K2): s7 K0bT pop 4 / 39,9, K2T pop 4 / 46,4; s4242 K0bT pop 3 / 43,7, K2T pop 3 / 50,5 (pop równy, różnica tylko w Porządku).
NASTĘPNY KROK: Evaluator (re-ocena poprawionego raportu); następnie orkiestrator: BRAK pytania do właściciela w tej rundzie (patrz §8); osobny temat pomiarowy po decyzji orkiestratora.
RUNDY: 3/5 (obrona w rundzie 3; operator SONNET po 2 rundach Haiku).
DEPLOY/PUSH: NIE WYKONANO

## Odpowiedzi na zarzuty

**1. PRZYJMUJĘ.** Werdykt A nie jest poparty pomiarem tej rundy. Potwierdzone w danych: 12/12 przebiegów hard bez buntu, maxPop 2–4, garnizon 2 jednostki przez całą grę. Hipoteza łańcucha buntu (pop 5 + brak garnizonu + niski Porządek) NIE została przetestowana w hard, bo seria hard nie osiąga pop 5 i nie usuwa garnizonu. Werdykt A wycofany jako wniosek tej rundy (§7).

**2. PRZYJMUJĘ.** Werdykt niespójny usunięty. Jednoznaczny wynik: NIEROZSTRZYGNIĘTE między A, B i C. (C) nie stwierdzono w żadnym kroku łańcucha. Częstość w realnej grze z aktywnym graczem NIE ZMIERZONO.

**3. PRZYJMUJĘ.** Rozstrzygającego pomiaru nie wykonano (hard z wymuszonym pop ≥ 5 i usuniętym garnizonem; seria normal z instrumentacją K0bN). Nie wykonano go w obronie, bo wymaga nowej instrumentacji (wymuszenie populacji, usunięcie jednostek, zapis rewolty) i długich przebiegów; zapisuję jako wymagany osobny temat (§8, §9). Operator nie wpisuje wyniku tej serii.

**4. PRZYJMUJĘ.** K0sH nie dostarcza danych o buncie: blokada końca tury (T18–T21) uniemożliwia dojście do T40. Wniosków z K0sH o buncie nie wyciągam. K0bT to seria z obejściem bramki skarbca, czyli inna od ścisłej bazy VANISH; używana tylko jako seria pasywna.

**5. PRZYJMUJĘ.** Wpływ podatków na złoto NIE ZMIERZONO (dump nie zawiera skarbca, runner nie loguje złota). Rozbicie linii szczęścia w hard NIE ZMIERZONO (humanCities ma tylko szPct/porPct/band/osiedle). Porównanie K2 vs K0bT porządkiem: w ziarnach 123 i 42 pop różni się (K2 pop 3 vs K0bT pop 2), więc nie służy do wniosku. Porównanie miarodajne tylko dla ziaren 7 i 4242 (pop równy w T30, patrz sekcja „TESTY/POMIARY”): podatki podnoszą Porządek o +6,8 (4242) i +6,5 (7) pkt w T30. Wniosek „zmniejsza ryzyko buntu” jest tylko opisem tych dwóch punktów pomiarowych.

**6. ODRZUCAM część „bez ostrzeżenia” z DOWODEM; reszta PRZYJMUJĘ.**
- Dowód: pomiary-r2 K0b s123 normal, city0: revoltWarning=true w T35, T36, T37, T38 z revoltGraceRemaining 3, 2, 1, 0; transfer do -99 w T39. Czyli w tym przebiegu ostrzeżenie (pole danych) pojawiło się 4 tury przed utratą miasta. Sformułowanie „bez wcześniejszego ostrzeżenia” jest w tym przypadku nieprawdziwe w sensie danych.
- Zastrzeżenie: czy ostrzeżenie jest WIDOCZNE dla gracza w UI, NIE ZMIERZONO. Pole revoltWarning to dane modelu, nie potwierdzony komunikat.
- „po czterech turach” (T35→T39) jest zgodne z danymi jednego przebiegu r2 normal (K0b s123). Nie uogólniam tego na inne ziarna.
- PRZYJMUJĘ: DECISION_REQUIRED z r2/r3 mieszał normal i hard; wariant B bez opisu skutku dla gracza. Całe sformułowanie DECISION_REQUIRED wycofane (§8).

**7. ODRZUCAM część „ziarna 123 i 42 identyczne” z DOWODEM; przyczyna PRZYJMUJĘ jako niezweryfikowaną.**
- Dowód: miasta startowe mają różne współrzędne w dumpie (s123 (51,48), s42 (90,24)), więc mapy są różne (nie kopia pliku).
- Fakt przyjęty: w K0bT pop i Porządek city0 są identyczne dla s123 i s42 przez T12–T40 (pop 2, porPct 44,5 od T13; maxPop 2, minPor 44,5@T13 w obu). Przyczyna tej identyczności NIE USTALONA. Hipoteza „wszystkie składniki szczęścia są niezależne od mapy” nie jest sprawdzona.

**8. ODRZUCAM część „brak śmierci garnizonu oparty tylko na braku wpisów summarize.js” z DOWODEM; hak pozostaje PRZYJMUJĘ.**
- Dowód: perTurn.units (lista jednostek gracza na każdej turze) = 2 jednostki (Zwiadowca + Wojownik) w K0bT s4242 przez T1–T40 i w K0bT s7 przez T1–T37. unitLog = 0 wpisów na wszystkich turach w czterech seriach K0bT. pbLoss = 0. Garnizon nie zginął w tych przebiegach.
- PRZYJMUJĘ: nie wywołano jawnie noteCityOwnerChangeForTest w K4 (hak istnieje w main.ts:5935, nie użyty w tej rundzie). Brak tej ścieżki nie wpływa na wniosek o garnizonie (zmierzony osobno).

**9. PRZYJMUJĘ.** Korekty K1 normal (minPor 20,7 dla 123 i 15,6 dla 4242) pochodzą z r2 i NIE zostały zweryfikowane w tej rundzie. Oznaczam je w raporcie jako „z r2, nie remierzone”. Nie są używane w żadnym wniosku r3.

## §7. Werdykt A/B/C (poprawiony)
- (A) zamierzona reguła: reguły są zamierzone (próg Porządku 12, łaska 3 tury, Osiedle pop 1–4, garnizon 20/jedn.) — to zapisy kodu. Czy łańcuch prowadzi do utraty miasta w realnej grze: NIEROZSTRZYGNIĘTE.
- (B) artefakt harnessu: NIEROZSTRZYGNIĘTE. Seria hard jest pasywna i nie osiąga pop 5 ani nie traci garnizonu, więc nie testuje mechanizmu buntu. W serii normal r2 (K0b s123, dane z pomiary-r2, zweryfikowany przebieg city0) miasto ma pop 5 od T34 i przechodzi do -99 w T39; utrata garnizonu w tym przebiegu (wg r2: T22–T23) NIE została zweryfikowana w tej obronie, więc zależność garnizon–bunt pozostaje NIE ZMIERZONO.
- (C) błąd gry: NIE STWIERDZONO (każdy krok ma regułę w kodzie; żaden wynik nie wskazuje na błędną implementację).
- Podsumowanie liczbowe (bez interpretacji): hard K0bT/K1T/K2T 0/12 buntów do T40; normal r2 K0b 1/4 (s123, T39), K1 0/4 (w tym K1 s123 zdobyte przez AI w T40, nie bunt); VANISH normal pasywny 2/4 (dane r4 z poprzedniej rundy, nie remierzone).

## §8. DECISION_REQUIRED — WYCOFANE
Poprzednie DECISION_REQUIRED z raportu operatora (§8) NIE jest gotowe do pytania właściciela:
- zawiera tezy z danych mieszanych (normal i hard w jednym zdaniu),
- rozstrzygający pomiar (hard z pop ≥ 5 bez garnizonu, normal z K0bN) nie został wykonany,
- wariant B nie ma opisu skutku dla gracza.
Nie zadawać pytania ABC do właściciela na tej podstawie. Orkiestrator decyduje o osobnym temacie pomiarowym (zakres: hard z wymuszonym pop 5 i usuniętym garnizonem; normal K0bN z zapisem revoltWarning, garnizonu i Porządku co turę).

## §9. NIE ZMIERZONO (bez zmian + dopisane)
Aktywny gracz z uzupełnianym garnizonem; hard z pop ≥ 5 i martwym garnizonem; złoto w K2; rozbicie linii szczęścia w hard; widoczność revoltWarning w UI; przyczyna identyczności city0 dla ziaren 123 i 42; K0sH do T40; K1 normal minPor (z r2, nie remierzone).

## §10. Uwagi dla orkiestratora
- Raport operatora 10-operator-claude.md zawiera werdykt A i tezy o „bez ostrzeżenia” — ten raport (30-obrona) ma pierwszeństwo w zakresie werdyktu i pytania.
- Zalecany osobny temat: rozstrzygający pomiar buntu (patrz §8). Bez niego A/B/C pozostaje nierozstrzygnięte.
- Pliki pomocnicze (JSON rozpakowane) są w scratchpad poza repo; nie commitowane.
