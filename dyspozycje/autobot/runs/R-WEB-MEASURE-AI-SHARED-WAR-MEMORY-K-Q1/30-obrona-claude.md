STATUS: PASS-WITH-NOTES
DOMAIN: GAME (pomiar; bez zmian gra/ w repo)
TEMAT: R-WEB-MEASURE-AI-SHARED-WAR-MEMORY-K-Q1
GOAL: (1) pomiar K: partie AUTO na maksimum, pary wojen AI↔AI, sojusze AI↔AI, wspólne wojny, baza vs kandydat; (2) żywy round-trip zapisu sharedWarMemory; (3) para gracz↔AI; (orkiestrator, DODATEK: także koalicja przeciw graczowi, warianty gracza, readback trudności).
ZMIANY/COMMIT: brak zmian w gra/. Commit obejmuje tylko pliki w runs/R-WEB-MEASURE-AI-SHARED-WAR-MEMORY-K-Q1/: ten raport i skrypt pomiar/ana-obrona-r2.py (analiza z liczbami poniżej, uruchamiana na danych z dane/).
Kandydat i baza bez zmian względem r1 (dane nie były ponownie mierzone): baza f9d97307d, kandydat ca94c35bf.

TESTY (ponowna analiza surowych danych, nie nowe partie):
Odpowiedzi na zarzuty:

ZARZUT 1 (diag.sojusze, NIE ZIDENTYFIKOWANA): PRZYJMUJĘ, częściowo wyjaśniam.
- Różnice w diag.sojusze: 33 tury z 99 (od t56); klucze top-level: probyOstatniaTura w 33 turach, powodyOdmow w 10 turach.
- probyOstatniaTura.probki: 559 pozycji równych, 59 różnych. Pola różne: relacja i zaufanie (59), gotowosc (22), jednorazowo powod, typCelu, cel, militaryRatio. Zaufanie kandydata wyższe w 16, niższe w 43 przypadkach.
- Para 13→1: t70 57,72 w obu wersjach; t71 55,88 (baza) vs 75,88 (kandydat), czyli +20,00. Różnica utrzymuje się, a oba przebiegi tracą ok. 1,4 pkt/turę (t72–74: baza 54,47/53,03/51,61; kandydat 74,47/73,03/71,61). Skok +20 jest zgodny z premią pamięci wspólnej wojny, ale to inferencja z danych; kodu nie czytałem w tej rundzie.
- Para 16→10: różnica −2,0 od t69 (67,12 vs 65,12), w t70 −2,0, w t74–75 −3,0 (53,90 vs 50,90; 51,27 vs 48,27). Nie ma zdarzenia w rekordzie tury, które by to tłumaczyło. MECHANIZM NIE ZIDENTYFIKOWANY.
- Dane: pamięć dodaje do zaufania dokładnie jednorazowo +20 w parze, która wspólnie wojowała, i potem zanika w tempie wspólnym z bazą. Spadki −2/−3 w parze 16→10 nie są wyjaśnione.
- Skrypt: pomiar/ana-obrona-r2.py (sekcje 1–2).

ZARZUT 2 (próg >8 par AI↔AI): PRZYJMUJĘ; wniosek poprawiony.
- Pole wars.aiAi > 8 w 7 turach (52, 53, 54, 55, 56, 66, 68), identycznie w bazie i kandydacie; max 9.
- Lista pairs w t52 ma 10 pozycji, w tym [1,23] i [7,22] z właścicielami spoza readback (8 owners: 0,1,4,7,10,13,16,19). Próg został więc zastosowany do zbioru zawierającego pary spoza AI.
- Po odfiltrowaniu do pozycji z obu właścicielami z 7 AI (1,4,7,10,13,16,19): maksimum 7 par (t40) w obu wersjach, zero tur powyżej 8. Oznacza to, że przekroczenie progu w polu aiAi wynika z par z właścicielami 22/23, a nie z par AI↔AI z readback. Wniosek "próg nie przekroczony" dla czystego zbioru AI ma poparcie w tej analizie (jeden przebieg, patrz zarzut 5).

ZARZUT 3 (czas ściany): PRZYJMUJĘ. summary.json: base wallSec = 2063, cand wallSec = 1967. Zapis "base ok. 1967 s" był błędny.

ZARZUT 4 (8 AI vs 7 AI): PRZYJMUJĘ. Readback owners = [0,1,4,7,10,13,16,19]: gracz (0) + 7 AI. Dispatch wymagał 8 AI. Argument civTypes=8 daje 8 podmiotów łącznie z graczem. Ta niezgodność nie była w r1 odnotowana jako założenie; odnotowuję ją teraz. Wszystkie wyniki dotyczą 7 AI + gracza.

ZARZUT 5 (jedno ziarno, jedna partia): PRZYJMUJĘ. Dane pochodzą z jednego przebiegu (seed 4242, t100) na wersję. Wynik 2/2 sojuszy AI↔AI w obu wersjach nie ma mocy statystycznej. Wniosek "pamięć nie zmienia sojuszy ani wojen" należy traktować wyłącznie jako obserwację z jednego przebiegu, nie jako wynik ogólny. Ziarna 7 i 123: NIE ZMIERZONO.

ZARZUT 6 (GOAL 2, 3, koalicja niewykonane): PRZYJMUJĘ. Stan:
- (2) round-trip zapisu sharedWarMemory: NIE ZMIERZONO (brak hooka testowego w bundlu).
- (3) para gracz↔AI, pamięć po wojnie gracza z AI: NIE ZMIERZONO.
- koalicja przeciw graczowi (ALLY3), liczba koalicji, atak na gracza, warianty gracza pasywny/z umowami, readback Normalny/Trudny: NIE ZMIERZONO.
- Potwierdzenie w danych: w rekordach obu wersji 0 wystąpień "coalition" i 0 wystąpień pól pamięci wspólnej (sharedWar/wspolnaWojna/pamiec). Pomiar tych punktów wymaga osobnego hooka, którego nie dodano w tej rundzie.
- Spełniony jest tylko punkt (1), i to częściowo (jeden przebieg, jedno ziarno, brak pomiaru wspólnych wojen i zaufania po wojnie z instrumentacji).

ZARZUT 7 (patch hooka bez dowodu zastosowania w obu bundlach): PRZYJMUJĘ, dowód dodany.
- Patch pomiar/patch-diplo-hook.cjs (md5 skryptu acc108e3) ma unikalną kotwicę (throw przy braku unikalności), więc nie może zostać zastosowany częściowo.
- Plik dist/index.html w obu bundlach zawiera zminifikowany ciąg diplomacyWarLevel??"latwa": base /home/user/vb-meas-base/dist/index.html md5 ce47039d; cand /home/user/vb-meas-cand/dist/index.html md5 7c9af681 (różne, bo kod kandydata różni się od bazy, nie przez patch).
- Readback diplomacyWarLevel=trudna w obu summary.json potwierdza działanie poprawki w czasie pomiaru.

TESTY — wyniki liczbowe (z surowego wyjścia skryptu ana-obrona-r2.py, 2 wersje, 99 tur):
- Tury z różnicą diag.sojusze: 33.
- Próbki probyOstatniaTura: 559 równych, 59 różnych; zaufanie kandydata wyżej 16, niżej 43.
- Pola różne w próbkach: relacja 59, zaufanie 59, gotowosc 22.
- wars.aiAi > 8: tury 52, 53, 54, 55, 56, 66, 68 (obie wersje); max 9.
- Czysty zbiór AI (7 owners): max 7 par wojen (t40), 0 tur > 8 (obie wersje).
- Wall: base 2063 s, cand 1967 s.
- Readback: diplomacyWarLevel=trudna, difficulty=hard, kosztJednostekPace=wysoki, owners 8 (gracz + 7 AI), civTypesArg=8, difficultyArg=trudny.
- Maksimum przyjęte: Trudny (AI i gracz), dyplomacja wojen „trudna”, koszt jednostek „wysoki”, 8 podmiotów łącznie z graczem (maks. dla Brązu wg skali mapy; bez innego zweryfikowanego maksimum).

BLOKADY:
- Brak hooka wspólnych wojen, pamięci i koalicji w rekordzie tury i w bundlu pomiarowym (GOAL 1 w pełni, 2, 3 i koalicja: NIE ZMIERZONO).
- Mechanizm spadków −2/−3 w parze 16→10 nieustalony (zarzut 1).
- Brak zgody na deploy/push — NIE WYKONANO.

RUNDY: 2/5 (Operator HAIKU, obrona)
NASTĘPNY KROK: (a) instrumentacja w rekordzie tury: wspólne wojny, pamięć (premia/zanik), koalicja, z powodami; (b) hook round-trip zapisu i scenariusz gracz↔AI; (c) seed 7 i 123 po zmianie instrumentacji; (d) wyjaśnić spadki −2/−3 w parze 16→10 po odczycie kodu ALLY2.
DEPLOY/PUSH: NIE WYKONANO

UWAGI-DLA-ORKIESTRATORA:
- Raport r1 (10-operator-claude.md) zawiera błędy: wall base/cand, "maks. pary wojen 9 vs 9 w progu", 8 AI (faktycznie 7 + gracz), "NIE ZIDENTYFIKOWANA" dla diag.sojusze (teraz częściowo wyjaśnione). Korekty są w tym pliku; 10-operator-claude.md nie został zmieniony.
- Skrypt analizy: runs/R-WEB-MEASURE-AI-SHARED-WAR-MEMORY-K-Q1/pomiar/ana-obrona-r2.py.
