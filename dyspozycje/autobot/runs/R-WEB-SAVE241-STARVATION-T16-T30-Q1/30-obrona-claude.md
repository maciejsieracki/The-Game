# R-WEB-SAVE241-STARVATION-T16-T30-Q1 — obrona Operatora (runda 1/5)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-SAVE241-STARVATION-T16-T30-Q1
GOAL: Zapis i wczytanie przez menu w turach 16/20/25/30 przy głodującym państwie; pomiar pokazuje, co jest zmierzone, a czego nie.
BAZA: a1fd92811 (kandydat Operatora, checkout detach); zmiana tylko w runnerze i w tym raporcie.

## Odpowiedzi na zarzuty Evaluatora

1. PRZYJMUJĘ. Runner nie porównuje ludności miast ani zdrowia jednostek. Hak `__nnsMeasureDebug` nie ma odczytu ludności ani zdrowia (`gateInfo`, `unitCount`, `playerCities` to jedyne odczyty; w `gra/src/main.ts` ok. l.35126 nie ma pola populacji ani zdrowia). Nowy hak odczytu wymagałby zmiany w `gra/src`, czego ten temat nie dopuszcza. Kryterium "ludność i zdrowie" pozostaje NIE ZMIERZONO. Dopisano to w komentarzu nagłówka runnera.
2. PRZYJMUJĘ. Checkpoint T16 jest przed pierwszym komunikatem głodu (komunikat pojawia się od tury 17, savedAt T16 granary 15). Głód realny dotyczy T20/T25/T30. Dopisano w komentarzu runnera. Wynik punktu T16 nie jest dowodem zapisu w głodzie.
3. PRZYJMUJĘ. Hak nie jest tylko do odczytu: `setPlayerGranary(0)`, `spawnAiUnits(0,40)` i 7× `grantPlayerGold(2000)` zmieniają stan. Równość skarbca przed/po dotyczy stanu zmodyfikowanego hakiem. Nagłówek runnera poprawiony, żeby to opisywał wprost.
4. PRZYJMUJĘ. Scenariusz z armią +40 jest sztuczny. Wariant naturalnego głodu (0 jednostek dodatkowych) NIE ZMIERZONO. Armia gracza spada z 42 do 27 w T28 i do 3 w T29/T30 (bitwy), więc T30 działa w innym reżimie niż T16–T25. Nie poprawiano wyniku, tylko opis.
5. PRZYJMUJĘ (bez dowodu). Nie mam bundla `/tmp/save241-op/index.html` w tym środowisku, więc nie zweryfikowałem SHA-256 (ani 859f8046, ani d90d4d1a). Rozbieżność SHA traktuję jako niezweryfikowaną. Barbarzyńcy, civTypes i rivers=9 nie zostały odczytane z gry. Maksimum miast-państw i rywali nie zostało zmaksymalizowane. Wszystko NIE ZMIERZONO.

## ZMIANY-COMMIT
- `gra/tools/save241-starvation-t16-t30.cjs`: poprawiony komentarz nagłówka (granica haka, zmienione pola, checkpoint T16 przed głodem, brak odczytu ludności i zdrowia). Logika runnera bez zmian. `node --check` przechodzi.
- `dyspozycje/autobot/runs/R-WEB-SAVE241-STARVATION-T16-T30-Q1/30-obrona-claude.md`: ten raport.

## TESTY
- `node --check gra/tools/save241-starvation-t16-t30.cjs`: OK (składnia).
- Nie uruchamiano ponownie przeglądarki ani runnera: brak bundla i brak zmian w logice pomiaru. Wyniki z raportu 10-operator-claude.md pozostają jak były, bez nowych liczb.

## BLOKADY
- Brak pomiaru ludności miast i zdrowia jednostek (brak haka odczytu, poza allowlistą gra/src).
- Brak pomiaru naturalnego głodu bez sztucznej armii.
- Brak pomiaru barbarzyńców, civTypes i rivers=9 przez odczyt gry.
- Maksymalny poziom: przyjęto zestaw z dispatchu (Trudny, koszty jednostek Wysoki, kultura trudna, dyplomacja trudna, barbarzyńcy trudny, rzeki High, civTypes 14). Pozycji rivers=9 nie odczytano z gry. Maksimum miast-państw nie zostało zmaksymalizowane.
- Wynik `PASS-WITH-NOTES` dotyczy tylko zakresu zmierzonego w 10-operator-claude.md; nie jest dowodem dla punktów z zarzutów 1, 4 i 5.

## RUNDY
1/5. Ostatni werdykt Evaluatora: zarzuty 1–5 (częściowe pokrycie kryterium; nie wszystkie zarzuty rozstrzygnięto dowodem). Decyzja wymagana: brak (zmiany nie dotyczą gry).

## NASTĘPNY KROK
Evaluator ponownie ocenia kryterium po poprawce komentarzy i raportu. Jeśli chce pomiaru ludności, zdrowia lub naturalnego głodu, to osobny temat z haka odczytu w `gra/src` i nowym pomiarem.

## UWAGI-DLA-ORKIESTRATORA
- Obrona nie dodaje żadnego haka ani nowego pomiaru. Gdy orkiestrator chce zamknąć kryterium "ludność i zdrowie", potrzebny jest osobny temat z hakiem odczytu.

DEPLOY/PUSH: NIE WYKONANO
