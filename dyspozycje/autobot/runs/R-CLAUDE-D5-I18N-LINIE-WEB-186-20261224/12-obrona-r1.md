STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-LINIE-WEB-186-20261224
GOAL: Każda ze 186 linii ma ustalony status z dowodem, a brakujące funkcje są opisane tak, żeby właściwy dział mógł je przejąć bez ponownego szukania.
ZMIANY/COMMIT: allowlista zachowana (tylko runs/R-CLAUDE-D5-I18N-LINIE-WEB-186-20261224/). Zmienione: tabela-186.tsv (tresc dosłowna w 18 wierszach; nowa kolumna duplikat_z; 10 duplikatów oznaczonych; 18 wierszy PRZENIESIONE → NIEUSTALONE; 6 wierszy tech/units/buildings/wonders po weryfikacji danych; 109 i 161 → NIEUSTALONE), 10-operator-r1.md (pola TESTY i BLOKADY, polecenie sprawdzające, grupy G-K, G-L, G-M, przydział 186 wierszy do grup, nowe liczby), 12-obrona-r1.md (ten raport). Bez zmian w kodzie, locales, rejestrze i gra/. Nie zmieniono 11-evaluator-r1.md (plik Evaluatora, nieśledzony, poza commitem). SHA commita: pole commit wyniku.
TESTY:
- Sprawdzenie treści (polecenie w 10-operator-r1.md, uruchomione po korekcie): wiersze=186, niedosłowne=[] (0 z 186; wcześniej 18).
- Liczby po deduplikacji (polecenie w 10-operator-r1.md): wiersze=186, unikalne=176, PRZENIESIONE=17, ODSTĘPSTWO=19, ZBĘDNE=25, BRAK=2, NIEUSTALONE=113; suma unikalnych 176.
- Pokrycie grup: każdy wiersz 1-186 w dokładnie jednej grupie (G-A..G-M), bez braków i duplikatów.
- Duplikaty (kolumna duplikat_z): dokładnie 10 wierszy (2, 4, 10, 13, 14, 54, 67, 122, 171, 173), każdy z identycznymi tresc/status/dowód jak wiersz pierwotny.
- git diff --check tabela-186.tsv i 10-operator-r1.md: RC=0.
- Dane (porównanie JSON, nie tylko nazw): counters.json i terrain-improvements.json bajt-w-bajt równe z portem (pin 9b019a7d8); civs.json i power-params.json bajt-w-bajt równe (07d2fbd72 i 9b019a7d8); buildings.json @9b019a7d8 różni się od portu (Mury, koszt_surowce w 30 rekordach); units.json @9b019a7d8 różni się w 21 rekordach polem 'Zastąp specjalnie', pole Tech zgodne; units.json @07d2fbd72 pole Tech różni się w 27 jednostkach; wonders.json @9b019a7d8 różni się (Kamień Ha'amonga, bonusy.teren); tech.json @9b019a7d8 różni się w 7 rekordach (bez klucza id), @07d2fbd72 w 5 rekordach; zbiór nazw tech 32/32 zgodny, kolejność różna.
- Greps w src-tauri/src (brak trafień): sum_basket_pn, fair_give_pn, trade_trust_from_deal, gift_trust_from_pn.
- installDiplomacyQueries: tylko definicja controller/diplomacyQueries.ts:57 i reeksport controller/index.ts:26; diplomacyQueries() rzuca wyjątek (controller/diplomacyQueries.ts:67).
- Nie uruchamiano cargo ani npm: zmian w kodzie nie ma. CARGO_TARGET_DIR nie utworzono, nic do usunięcia.
BLOKADY: brak blokad wykonawczych. Rozstrzygnięcia poza zakresem obrony (wymagają działu lub decyzji właściciela, bez nich wiersze zostają NIEUSTALONE): (a) zapisana decyzja o rozbieżnych danych tech.json, buildings.json (Mury, koszty), units.json (Zastąp specjalnie; Tech @07d2fbd72), wonders.json (Kamień Ha'amonga) — dział danych; (b) instalacja DiplomacyQueriesProvider (P5.6-Z5) — D3; (c) tempo i identyfikatory właściciela w wycenie koszyka (G-K, G-L) — D3.
RUNDY: 1/5 (obrona w rundzie 1, po zarzutach Evaluatora r1 = FAIL).
NASTĘPNY KROK: Evaluator r2 sprawdza korekty (tabela-186.tsv, 10-operator-r1.md, ten raport) względem L1-L5; Final Control po PASS.
DEPLOY/PUSH: NIE WYKONANO

## Odpowiedzi na zarzuty Evaluatora r1

1. PRZYJMUJĘ — wiersz 185 (power-labels.ts:19). Treść wpisana dosłownie: `return loadPowerOpcje().hudEtykietaPl || MOC_LABEL_PL;` (git show 07d2fbd72:gra/src/ui/power-labels.ts:19; operator `||`, nie komentarz). Dowód PRZENIESIONE opisany jako fallback: port src-tauri/frontend-v2/src/ui/power-labels.ts:21 `return staticCatalog().labels.powerHudLabelPl || MOC_LABEL_PL;`. Dodatkowo power-params.json bajt-w-bajt równe web 07d2fbd72 i portowi. Zakres linii portu poprawiony na :20-22 (return :21).

2. PRZYJMUJĘ — wpisano treść dosłowną dla 17 wierszy wskazanych w zarzucie (6, 7, 18, 64, 85, 87, 105, 107, 109, 121, 122, 131, 154, 155, 156, 160, 183) plus wiersz 185 z pkt 1. Sprawdzenie skryptem (polecenie w 10-operator-r1.md): niedosłowne = [] dla 186 wierszy. Wiersze 6, 105, 160 z próby L3 są teraz dosłowne. Zgłoszenie „treść zgodna 15/15” z r1 było błędne; po korekcie 15/15 wierszy z tej próby zgadza się dosłownie.

3. PRZYJMUJĘ — zdeduplikowano przez oznaczenie, bez przenumerowania (numery wierszy zostają, grupy i odwołania pozostają ważne). Kolumna duplikat_z: 2→1, 4→3, 10→9, 13→12, 14→12, 54→53, 67→66, 122→121, 171→170, 173→172 (dokładnie 10 duplikatów, zgodnie z zarzutem). Wszystkie liczby i suma L5 liczone po 176 unikalnych wierszach. Raport mówi wprost: 186 to wpisy K4, unikalnych linii weba jest 176.

4. PRZYJMUJĘ — 18 wierszy przeklasyfikowano na NIEUSTALONE z dopiskiem „Rust-only, niepodłączone” (5, 6, 7, 8, 16, 20, 22, 23, 26, 28, 29, 31, 32, 34, 72, 77, 78, 88). Dowody: greps sum_basket_pn, fair_give_pn, trade_trust_from_deal, gift_trust_from_pn w src-tauri/src dają 0 trafień; diplomacyQueries() rzuca wyjątek (controller/diplomacyQueries.ts:67); installDiplomacyQueries nie jest wywoływana w src-tauri/frontend-v2/src (tylko definicja :57 i reeksport controller/index.ts:26). Wiersze 77, 78, 88 port czyta z DTO providera, nie przez funkcje Rust: port :2073 `s.summaryFairMinPn`, port :2137 `s.giftTrust?.delta`. Wybrano NIEUSTALONE zamiast nowej kategorii (L1 zamyka listę statusów). Wiersze 16 i 31 nie są już PRZENIESIONE.

5. PRZYJMUJĘ ze zmianą statusu, z jednym odrzuceniem uzasadnienia. Zamiast ODSTĘPSTWO wpisano NIEUSTALONE dla wierszy 108, 140, 163, 164, 179 (pin 9b019a7d8; tech.json: 7 rekordów różni się, P-1) i 165 (pin 07d2fbd72; tech.json: 5 rekordów różni się). ODSTĘPSTWO w L1 wymaga zapisanej decyzji z numerem tematu lub właściciela; nie znaleziono decyzji o tych rekordach, a P5-5-PORT-POZIOM2.md:121 notuje rozbieżność jako otwartą. Dowód P-1 i odniesienie do działu danych są w kolumnie dowod. Wiersz 42: status zmieniono na NIEUSTALONE, ale ODRZUCAM uzasadnienie „dane rozbieżne w treści”: dla 42 zbiór 32 nazw jest identyczny (set equal, pole Technologia nie różni się), różna jest tylko kolejność (web poz. 2 Garncarstwo, port poz. 2 Murarstwo; oba bez sortowania: gra/src/ui/diplomacyTradeBasket.ts:453-457, src-tauri/frontend-v2/src/ui/diplomacyTradeBasket.ts:447-451).

6. PRZYJMUJĘ — parzystość danych sprawdzona porównaniem plików (per pin wiersza), nie nazwą:
   - PRZENIESIONE po sprawdzeniu: 111 (counters.json bajt-w-bajt @9b019a7d8), 176 (civs.json bajt-w-bajt @07d2fbd72 i @9b019a7d8), 105, 107, 160, 178 (terrain-improvements.json bajt-w-bajt @9b019a7d8), 110, 162 (pole Tech w units.json zgodne w 75/75 rekordach @9b019a7d8).
   - NIEUSTALONE po sprawdzeniu: 177 (buildings.json @9b: 43 vs 44 rekordy, koszt_surowce w 30 rekordach), 180 (units.json @9b: 21 rekordów 'Zastąp specjalnie'), 181 (wonders.json @9b: Kamień Ha'amonga bonusy.teren), 186 (units.json @07d2fbd72: pole Tech w 27 jednostkach), 109 i 161 (filtr techUnlock na buildings.json @9b: 'Mury' vs 'Mury ceglane' (Budownictwo) i 'Mury kamienne' (Murarstwo)).
   Uwaga: 181 ma pin 9b019a7d8. Przy pinie 07d2fbd72 wonders.json jest bajt-w-bajt równe portowi; to wpisano w dowodzie.

7. PRZYJMUJĘ — dodano grupy: G-K tempo gry w wycenie koszyka (18, 19, 27, 33, 35), G-L identyfikatory właściciela (24, 25, 95, 96), G-M renderowanie pozycji koszyka, PRZENIESIONE (37, 51, 68, 80, 81, 82). Wiersze z rozproszonych grup przypisano: 5-8, 16, 20, 22, 23, 26, 28, 29, 31, 32, 34 do G-B (Rust-only, provider); 72, 77, 78, 88 do G-D; 118 do G-C; 109, 161 do G-I. Pokrycie 1-186 w grupach sprawdzone skryptem: suma 186, bez duplikatów, bez braków. Grupy G-K, G-L są w podsumowaniu L5 (10-operator-r1.md).

8. PRZYJMUJĘ — 10-operator-r1.md ma pola TESTY i BLOKADY oraz polecenie sprawdzające (blok kodu), a wynik polecenia jest wpisany w raport.

9. PRZYJMUJĘ (nit) — rozbieżność dispatchu zapisana: 00-dispatch.md podaje 17 plików, tabela ma 16 (bez unitMiniPreview.ts i diplomacyAcceptanceBalance.ts, poza zakresem K4). Liczba 186 zgadza się z dispatchem. Zapisano w 10-operator-r1.md (sekcja „Rozbieżność dispatchu”).

## Zastrzeżenia obrony (nie są odpowiedziami na zarzuty)
- Piny są mieszane (9b019a7d8 i 07d2fbd72). Web zmieniło dane między tymi pinami (np. units.json pole Tech, wonders.json). Status każdego wiersza opisuje stan przy jego pinie, nie jeden „bieżący” stan. Wybór pinu dla L4 należy do orkiestratora/Final Control.
- Trailer commita: zastosowano Co-Authored-By: Claude Haiku 5.5 zgodnie z wytycznymi sesji, a nie wiersz z tekstu zadania („Claude <noreply@anthropic.com>”). Jeśli orkiestrator wymaga dokładnie tamtego wiersza, trzeba go poprawić.
- Plik 11-evaluator-r1.md (nieśledzony) nie jest w commicie.

DEPLOY/PUSH: NIE WYKONANO
