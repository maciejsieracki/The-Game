# R-WEB-CITYSTATE-GROWTH-ASYMMETRY-Q1 — Obrona Operatora (Claude), runda 1/5

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (analiza istniejących przebiegów JSON i kodu; bez zmian w gra/src, gra/data, gra/tools)
TEMAT: R-WEB-CITYSTATE-GROWTH-ASYMMETRY-Q1
GOAL: rozstrzygnąć, dlaczego miasta-państwa o egipskich nazwach rosną mocniej przy graczu-Egipcjaninie niż przy graczu-Grekach. Ta obrona koryguje wnioski Operatora r1 (10-operator-claude.md) i dokłada tabelę tura po turze z danych JSON.
ZMIANY/COMMIT: tylko pliki w runs/R-WEB-CITYSTATE-GROWTH-ASYMMETRY-Q1/:
- 30-obrona-claude.md (ten raport),
- evidence/analiza-tabel-tura.py (skrypt odczytu JSON, `python3 -I`),
- evidence/tabela-tura-po-turze.md (wynik skryptu: 4 runy główne 30 tur, seedy 4242 i 1337; 2 runy max 20 tur, seed 4242).
Źródło JSON: origin/claude/sprawdzenie-funkcjonalnosci-ek4ra0, katalog R-WEB-EGYPT-EARLY-POPULATION-GROWTH-AUDIT-Q1/evidence/ (run-*.json, max/run-*.json). Kod bazowy: c9262ba3e (checkout detached), bez zmian w kodzie gry.

## Brak nowego przebiegu Chromium (NIE_ZMIERZONO)
W tej obronie NIE uruchomiono Chromium. Dane pochodzą z poprzedniego runu harnessu. Kryterium binarne dopuszcza analizę JSON i taką analizę wykonano. Odczyt cywilizacji właściciela i rozbicie składowych wzrostu wymagają haka (patrz „Co nadal nierozstrzygnięte").

## Odpowiedzi na zarzuty Evaluatora

**Zarzut 1 (limit +1 nie tłumaczy +4/+5; skok 22,5 w T25 niewyjaśniony; „mechanizm” brzmi jak ustalenie): PRZYJMUJĘ.**
Wniosek „ten sam mechanizm tłumaczy obie różnice” usuwam. Stan po weryfikacji JSON i kodu:
- Limit populacji bez budowli: `cityPopulationCap` (gra/src/game/economy.ts ok. l. 1108–1125) = akwedukt_prog_ludnosci (domyślnie 5, economy.ts:239) + delta z civ-matrix `lud_limit_populacji` (egipt = 2, grecy = 1; gra/data/civ-matrix.json, parametr `lud_limit_populacji` cywilizacji). Różnica sufitu = +1, potwierdzona w runie max: Teby (egipt, owner 53) T20 = 7 = 5+2, Sparta (grecy, owner 53) T20 = 6 = 5+1 (max-run-egipt-4242.json / max-run-grecy-4242.json, tabela w evidence/tabela-tura-po-turze.md).
- Główne runy, P1 (Teby/Sparta, pozycja (58,30)), T20–T30: obie plateau (6 i 5) NIE są ograniczone sufitem (sufit 7 i 6). Wskaźnik wzrostUlamkowy jest stały (0,3025 i 0,0275) przez T20–T30, czyli brak akumulacji z karmienia. Plateau wynika z żywności, nie z limitu. Limit nie tłumaczy więc różnicy +1 w P1 w głównych runach.
- Główne runy, P2 i P3: populacja 10 przekracza sufit bez budowli (7 lub 6). Wartość 10 = 8 + 2 zgadza się z Spichlerzem I (spichlerz_prog_ludnosci = 8, economy.ts:240) plus delta egipt. Potwierdzone dwukrotnie: Abydos (63,35) seed 4242 T30 = 10; Heliopolis (41,42) seed 1337 T25 = 10 (wcześniej 7 w T20). Hipoteza: miasta-państwa egipskie budują Spichlerz, grecy nie. Budowle nie są w dumpie, więc to NIE_ZMIERZONO.
- Era +1 (tempo ×1,5 daje 1,5 pp): w T1 Teby 21 vs Sparta 19,5, czyli 14 vs 13 po podzieleniu przez 1,5. W T10 jednak Teby i Sparta mają po 14,25, Abydos i Teby po 13,5, a tylko Heliopolis vs Korynt różnią się (17,25 vs 15,75). Pojedyncza składowa „cywilizacja” nie wyjaśnia więc wszystkich wartości. Inna składowa (szczęście/zdrowie) w tych miastach kompensuje +1. To NIE_ZMIERZONO.
- Skok 22,5 w T25 (Abydos seed 4242): racja przeskakuje z 1,5 na 6 i z powrotem, a wzrost idzie za poziomem racji. Składowa racji zależy od żywności w mieście, czyli od pól w zasięgu. Ta zależność jest w danych, ale pól nie zmierzono.

**Zarzut 2 (brak odczytu cywilizacji właściciela miast-państw): PRZYJMUJĘ.**
Dump nie zawiera cywilizacji właściciela. Pole `civ` w JSON to cywilizacja gracza, nie miast-państw. Dowód kodowy (bez odczytu w grze): gra/src/main.ts:12020 `const rivalCivId = isSecondFounder ? (secondHumanCivIdForRivals ?? _menuCivId) : _menuCivId;`, :12090 `aiOwnerCivMap.set(ownerId, rivalCivId);` (miasta-państwa „tego samego typu” jak gracz). Hak `?civTest=1` nie był dodany w tej obronie. Stan: cywilizacja miast-państw = NIE_ZMIERZONO w grze, wynika z kodu.

**Zarzut 3 (brak tabeli tura po turze i brakujących pól): PRZYJMUJĘ (częściowo uzupełnione).**
Dodana tabela wszystkich tur dla miast-państw z JSON: evidence/tabela-tura-po-turze.md (generator: evidence/analiza-tabel-tura.py). Kolumny: pop, wzrostProcent, poziomRacji, wzrostUlamkowy. Brak w dumpie (NIE_ZMIERZONO): wiek miasta, pola w zasięgu, Spichlerz/budowle, szczęście, składowe wzrostu, tempo per miasto poza wzrostProcent. wzrostProcent jest sumą po tempie ×1,5 (zgodność: 21/1,5 = 14, 19,5/1,5 = 13, 22,5/1,5 = 15, 13,5/1,5 = 9).

**Zarzut 4 (b: pola/teren „wykluczone przez konstrukcję”, a pola T10–T30 nie były mierzone): PRZYJMUJĘ.**
Stwierdzenie „wykluczone” usuwam. Pozycje startowe są identyczne, ale żywność i racja w T10–T30 zależą od pól w zasięgu, których nie zmierzono. Przykłady z JSON: Abydos seed 4242 racja 1,5 → 6 → 1,5 w T20–T30; Teby seed 1337 racja 1 w T25 i 4,5 w T30. Status (b): NIE_ZMIERZONO, nie wykluczone.

**Zarzut 5 (d: losowość; „mała” oparta na dwóch różnych mapach; obrona nie powtórzyła RNG; brak dowodu z poprzedniego FC): PRZYJMUJĘ.**
- Nie powtórzono wariantu 3 razy z różnym RNG. Porównanie seed 4242 vs 1337 to porównanie dwóch map, nie rozrzutu RNG. Stwierdzenie „mała” wycofuję: NIE_ZMIERZONO.
- Odwołanie do „0 różnic w T30 przy powtórzeniu” z 50-final-control poprzedniego tematu nie znajduje potwierdzenia w plikach gałęzi (50-final-control-claude.md ani 30-obrona-claude.md nie zawierają wyniku powtórzenia). Nie przytaczam go jako dowodu.
- Uwaga metodyczna: powtarzalność przy stałym ziarnie nie wyklucza, że losowość zależna od cywilizacji (zmienna liczba losowań) przesuwa RNG. To też NIE_ZMIERZONO.

**Zarzut 6 (poziom pomiarów: główne tabele to nie maksimum; brak ustawień w raporcie; max tylko 20 tur i seed 4242): PRZYJMUJĘ.**
Ustawienia (z pola `settings` w JSON), które należy podawać zamiast „wariantu domyślnego”:
- Główne runy (oba seedy, obie strony): gameDifficulty = hard, csDifficulty = hard, ration = 6, pracaPercent = 100, wzrostLudnosciPace = wysoki, kosztJednostekPace = niski, bez ustawień barbarzyńców i kultury w JSON (domyślne). To NIE jest maksimum; nazwa „wariant domyślny” była myląca.
- Runy max (seed 4242, 20 tur): kosztJednostekPace = wysoki, barbariansLevel = trudny, kulturaReligiaLevel = trudny, kulturaReligiaLevelAI = trudny, civTypesCount = 14, reszta jak wyżej. Trudny = najwyższy poziom nazwany w grze (łatwy/normalny/trudny).
- Max dla seeda 1337: NIE_ZMIERZONO. Brak przebiegu 30 tur na maksimum (poprzedni FC: seed 1337 grecy zatrzymany w T14).
Wyniki max (seed 4242, owner 53–55, z JSON): T10 egipt 2+3+2 = 7, grecy 2+3+2 = 7 (0); T20 egipt 7+6+5 = 18, grecy 6+5+5 = 16 (+2). Wcześniejsza różnica „16 vs 16” w poprzedniej rundzie dotyczyła grupy ownerId 9 (inna grupa) i nie jest tą samą cywilizacją (zgodnie z raportem Operatora).

**Zarzut 7 (nieprecyzyjny cytat ~l. 21356): PRZYJMUJĘ.**
Sprawdzone w gra/src/main.ts:
- 21352–21356: mapa cywilizacji dla gracza (`ownerCivMap.set(me, …)` w :21353); to nie jest ścieżka miast-państw.
- 44212–44217: mapa `ownerCivMap` budowana z `_menuCivIdByOwner` (gracz) oraz z `aiOwnerCivMap` (:44216–44217, miasta-państwa).
- 45962: `ownerCivByOwnerId: ownerCivMap` przekazany do wzrostu.
- Odwołanie „~l. 10659 civKeyForOwnerId” z raportu Operatora NIE zostało zweryfikowane i je usuwam.
Wniosek kodowy (przypisanie civ miast-państw → wzrost) pozostaje, zmienia się tylko cytowanie.

**Zarzut 8 (brak własnego przebiegu Chromium i evidence w katalogu tematu): PRZYJMUJĘ.**
Tej obrony nie uzupełniam nowym przebiegiem. Dowód to analiza JSON z gałęzi dispatchów (kryterium binarne tego dopuszcza). Skrypt odczytu i wynik są w evidence/ tego katalogu, żeby było widać, skąd liczby. Rozstrzygnięcie składowych i cywilizacji wymaga decyzji orkiestratora o kolejnej rundzie z hakiem (patrz niżej).

## Poprawiony wniosek (dla FC)
1. Mechanizm dziedziczenia cywilizacji przez miasta-państwa „tego samego typu” jest potwierdzony kodowo (main.ts:12020, :12090, :44212–44217, :45962) i w danych (era +1 widoczna w T1: 21 vs 19,5; limit +1 widoczny w max T20: 7 vs 6).
2. Plateau P1 w głównych runach (6 vs 5) NIE wynika z limitu (sufit 7/6 nieosiągnięty, wzrostUlamkowy stały). Przyczyna: żywność, NIE_ZMIERZONO w polach.
3. Różnice +4/+5 w P2/P3 (pop 10 vs 5–6) są zgodne z Spichlerzem I w mieście egipskim (8 + 2 = 10). Hipoteza, nie potwierdzona budowlami. Czy miasto-państwo buduje Spichlerz zależnie od cywilizacji właściciela, NIE_ZMIERZONO (kandydat osobny, patrz UWAGI).
4. Udział składowych (era vs limit vs budowle vs żywność) w łącznej różnicy: NIE_ZMIERZONO. Wcześniejsze zdanie „przyczyna główna: a” cofam do „kandydat, mechanizm potwierdzony, udział nierozstrzygnięty”.

## Testy i bramki
Brak zmian w gra/. Nie uruchamiano npm w gra/ ani build. Bramki kodu nie były wymagane.

## BLOKADY
- Cywilizacja miast-państw w grze: NIE_ZMIERZONO (brak odczytu w dumpie, brak haka).
- Składowe wzrostu (racje, zdrowie, szczęście, cywilizacja, zaopatrzenie) i budowle miast-państw: NIE_ZMIERZONO (brak w JSON).
- Pola w zasięgu T10–T30: NIE_ZMIERZONO.
- Maksimum dla seeda 1337 i 30 tur na maksimum: NIE_ZMIERZONO.
- Powtórzenie RNG na tej samej mapie: NIE_ZMIERZONO.

## RUNDY
1/5 (obrona Operatora r1). Ostatni werdykt: brak (Evaluator r1 z zarzutami 1–8).

## NASTĘPNY KROK
Final Control (Sonnet): zweryfikować tabelę w evidence/tabela-tura-po-turze.md względem JSON (skrypt odtwarza całość) i poprawione wnioski 1–4. Orkiestrator decyduje, czy otworzyć rundę 2 z hakiem odczytu: cywilizacja właściciela miasta-państwa, składowe wzrostu z GrowthPercentBreakdown, budowle miast-państw (Spichlerz) i pola w zasięgu, na ustawieniach maksymalnych, oraz 3 powtórzenia RNG na jednej mapie.

## UWAGI-DLA-ORKIESTRATORA
- Pytanie ABC do właściciela (dopiero po wyniku rundy 2, przez orkiestratora): czy miasta-państwa „tego samego typu” co gracz mają dziedziczyć premie wzrostu i limit populacji cywilizacji gracza. Warianty i skutki jak w 10-operator-claude.md (UWAGI-DLA-ORKIESTRATORA).
- Kandydat poza zakresem (do zbadania osobno, NIE badane): profil AI miast-państw zależny od cywilizacji (`civAiProfilMapy(data, rivalCivId) === 'kopia_typu_obronna'`, gra/src/main.ts:12094, gra/src/game/civ-ai-data.ts:64) może zmieniać decyzje budowy (np. Spichlerz). Czy tak jest, nie sprawdzono. Możliwy trzeci mechanizm obok a–d.
- Poza zakresem (z raportu Operatora, nie badane): dwie ścieżki rivalCivId (isSecondFounder, secondHumanCivIdForRivals) w gra/src/main.ts:12020.

DEPLOY/PUSH: NIE WYKONANO
