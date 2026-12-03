# 20-evaluator-claude — R-WEB-MAP-RIVER-Q47B-COAST-STREAMS-Q1 (runda 2/5, Evaluator)

STATUS: FAIL
DOMAIN: GAME
TEMAT: R-WEB-MAP-RIVER-Q47B-COAST-STREAMS-Q1
GOAL: niezależna ocena kandydata 8d0dd329b (baza 8063aa973); Evaluator nie wydaje werdyktu końcowego.
ZMIANY-COMMIT: tylko ten raport. Allowlista kandydata: `git diff --name-only 8063aa973..8d0dd329b` = tylko `.../10-operator-claude.md`. Brak zmian w gra/, brak osłabionych testów, brak zmian logiki.
DEPLOY/PUSH: NIE WYKONANO

## Odtworzone bramki (surowe wyniki, kandydat 8d0dd329b, npm ci --ignore-scripts)
- tsc --noEmit: exit 0
- logic-test: LOGIC OK (213/213)
- river-tree-proportion-test --quick: 68 pass / 0 fail (mutacja czerwona)
- river-coast-streams-q47b-test: 8 pass, 0 fail (F: wariant B wyłączony -> 0 dodatkowych krótkich rzek na lądach 57+)
- river-mouth-gap-enforce-test: 2 pass, 2 fail (kontynenty s42 worst 13, pangea s7 masa 7056 worst 13) - zgodne z raportem operatora, limit 7 niespełniony
- map-gen-regression-test: NIE uruchamiano (operator też NIE ZAKOŃCZYŁ).
- Mutacja własna: nie wykonano (runda bez zmian kodu; testy dowodowe z r1).

## Własny pomiar czasu (generateMap, rivers=high, 84x60 pangea s7 lf 0,35, 3 powtórzenia, sekwencyjnie, loadavg ok. 3,6-4,6 na 4 rdzeniach)
- baza 4aadd3f01 (git archive, bez Q40=C i B): 3054, 1851, 1816 ms
- kandydat, wariant B wyłączony (setRiverCoastStreamsLargeOverride(false)): 9179/9671/10184 oraz 8778/9395/10996 ms
- kandydat z B: 9070/10131/11605 oraz 9073/9145/9204 ms; kandydat 2. pomiar 9278/9012/9989 ms
- Wniosek: pangea 84x60 jest ok. 4-5x wolniejsza niż baza (>> +20%); wzrost pochodzi z kodu Q40=C (B dokłada ok. 0-5%). Potwierdza kierunek z raportu operatora (+166%), a skala jest większa niż u niego. Rozjazd z r1 (tam kandydat szybszy) nie został wyjaśniony.

## ZARZUTY
1. Kryterium czasu (<= +20%) NIESPEŁNIONE dla pangei: własny pomiar 84x60 s7 baza ~1,8-3,1 s vs kandydat ~9-10 s. Operator podał to jako "NIE_ZMIERZONO jako stabilna liczba", choć wynik powtarza się w obu rozmiarach i w moim pomiarze; brak ustalenia przyczyny (faza generatora).
2. Limit odstępu ujść 7 pól niespełniony na 3 lądach 168x120 (2005 i 1011 pól: 8 i 13; pangea 7056 pól: 13). Przyczyna nieustalona; punkt 4 dispatchu (wariant diagnostyczny bez halo) NIE_ZMIERZONO.
3. map-gen-regression-test niezakończony ani na kandydacie, ani na bazie (wymagane przez pkt 2 dispatchu) — brak wyniku.
4. Pkt 5 dispatchu (nowy test mutacyjny dla asercji B/D/E z zarzutu 4 Evaluatora r1) NIE WYKONANO; mutacja M-B nadal otwarta.
5. Zgodność zapisów: tylko analiza kodu + porównanie sha generatora; brak testu zapis(baza)->wczytanie(kandydat); stare zapisy bez mapSnapshot dostają inną sieć rzek (zmierzone: pangea s7 454 vs 1055 heksów rzek) — skutek dla gracza do decyzji właściciela.
6. Pomiar czasu operatora na silnie obciążonej maszynie (loadavg do 5,9, drugi proces regresji), baza kontynenty s42 168x120 114 s vs 52 s w r1 — liczby % dla kontynentów (-37% itd.) niewiarygodne; wymagane 5 powtórzeń wykonano, ale bez kontroli obciążenia nie spełniają "stabilnego pomiaru".
7. Raport operatora: dispatch wymaga 6 map, zmierzono 7 (nieszkodliwe, odnotowane); landFraction założone (0,30/0,35) - jawnie zgłoszone, bez zarzutu.

## BLOKADY
Brak INFRA (podpis commitu zadziałał, o ile commit przeszedł).

## RUNDY
Evaluator r2/5.

## NASTĘPNY KROK
Final Control; zalecenie: nie wdrażać, dopóki czas pangei (zarzut 1) i test regresji (3) nie zostaną rozstrzygnięte.

## UWAGI-DLA-ORKIESTRATORA
- Kod kandydata 8d0dd329b = kod 8063aa973 (zmieniony tylko raport). Narzut czasu pangei pochodzi z Q40=C, nie z B (przełącznik B wyłączony nadal ~9,5 s).
- Skrypt pomiarowy: scratchpad/bt.cjs (poza repo).
