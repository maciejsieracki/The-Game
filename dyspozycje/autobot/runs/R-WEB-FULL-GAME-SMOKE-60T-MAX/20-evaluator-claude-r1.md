# R-WEB-FULL-GAME-SMOKE-60T-MAX — raport Evaluatora (runda 1/5)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (pomiar partii; zero zmian gra/src i gra/data)
TEMAT: R-WEB-FULL-GAME-SMOKE-60T-MAX
GOAL: niezależna ocena kandydata f2e955081 (baza e2c45b6ab52ad01a288f44250208b0bbd888b63f): 8 partii po 60 tur, tabela, porównanie KAND vs BAZA przy równym mapHash, anomalie z dowodem.
ZMIANY-COMMIT: tylko ten raport. Oceniany: f2e955081.
DEPLOY/PUSH: NIE WYKONANO
RUNDY: 1/5

## Zakres sprawdzenia (co zrobiłem, czego nie)
- Allowlista: `git diff --name-only e2c45b6ab..f2e955081` = 14 plików, wszystkie w `dyspozycje/autobot/runs/R-WEB-FULL-GAME-SMOKE-60T-MAX/**` oraz `gra/tools/smoke-60t-analyze.cjs`, `gra/tools/smoke-60t-compare.cjs`. Zero zmian w gra/src, gra/data, istniejących narzędziach (`git diff --stat` na tych ścieżkach puste). Brak osłabionych testów (testów nie ma, temat pomiarowy).
- tsc / 5 bramek referencyjnych: dla tematu pomiarowego bez zmian kodu gry nie dotyczą (diff nie dotyka gra/src); nie uruchamiałem. Własna mutacja: nie dotyczy (brak testów dowodowych).
- Niezależne przeliczenie z surowych wierszy (`scratchpad/smoke60/runs/*/seedN.jsonl`, zachowane lokalnie, NIE w repo): `node gra/tools/smoke-60t-analyze.cjs <scratchpad>/smoke60` odtworzyło tabelę Operatora (59 wierszy/partię, stop null, mapHash 4631ba1b022dbec5 / 4c21347af979b7fe / ed653d7e00cff4a2 / e2265b284dfe37d5 równe w parach, błędy konsoli 0, miasta gracza i AI, wojny, blokady NNS, mediany czasu). Summary JSON w repo zgodne (endTurn 60, difficulty trudny, unitCostPace wysoki, endTurnHelper true).
- NIE odtwarzałem samych partii na żywo (~17-20 min/partię x 8; poza budżetem rundy). Wynik oparty na surowych danych Operatora, nie na własnym przebiegu: NIE ZMIERZONO samodzielnie.
- Poziom maksymalny: za maksimum uznaję to, co dispatch wskazuje (Trudny + tempo kosztów jednostek wysokie); patrz zarzut 1.

## Zarzuty
1. Ustawienia maksymalne (zasada testowania) tylko częściowo: buildingCostPace='niski', ruchSwiataPace='krotki', barbarzyńcy 'normalny' (enum ma 'trudny'), gęstości świata 'Normalnie', suwak puli Pracy na ulepszenia (zasada 100%) nie ustawione; Operator nie ustalił, który wariant jest maksymalny (sam pisze „NIE zmierzono"). Dowód: 10-operator §1; `gra/src/main.ts` 35196 (`buildingCostPace: 'niski' ... ruchSwiataPace: 'krotki'`), `gra/src/ui/newGameFlow.ts:208` (BarbariansLevel obejmuje 'trudny'). Wnioski dotyczą konfiguracji „trudny + koszty jednostek wysokie + reszta domyślna", nie pełnego maksimum.
2. Utrata miasta gracza opisana niedokładnie, brak „przez kogo" (wymagane w dispatchu pkt 2 i 3). Seed 7 T24 do T25 (kand i baza): gracz miasta 1 do 0, jednostka 1 do 0, a jednocześnie AI owner 31 miasta 13 do 14, owner 13 jednostki 12 do 18, owner 25 jednostki 2 do 4. Czyli miasto wygląda na PRZEJĘTE przez AI (owner 31), a nie „znika", jak pisze raport §2. Seed 2026 T31 do T32: żaden AI nie zyskał miasta (AI miasta bez zmian), więc miasto zniknęło bez przejęcia — niewyjaśnione. W obu przypadkach `wars.withPlayer=0` w turach poprzedzających. Wniosek raportu „zdarzenie 'AI zajmuje puste miasto gracza' nie wystąpiło" w seed 7 jest niepoparty: jednostka i miasto znikają w tej samej turze, a przejmujący AI (31) istnieje; czy miasto było puste w chwili zajęcia (ścieżka Q57=C) nie rozstrzygnięto (events.log T25 nie sprawdzony). KAND=BAZA identycznie, więc brak różnicy jest zmierzony, ale mechanizm Q57=C w pełnej partii pozostaje NIE ZMIERZONO; przyczynę utraty należy sprostować.
3. Ostrzeżenia konsoli NIE ZMIERZONO, choć dispatch żądał „błędów/ostrzeżeń"; `stdout.log` partii istnieje i dałoby się je policzyć (szybki grep „warn" w kand-7/stdout.log = 0 trafień). Raport zgłasza tylko error/pageerror.
4. Dowody w repo niepełne: raport §5 deklaruje „summary, events, stdout, analiza", a w commicie są tylko summary JSON, analysis.json i owner1-diff-seed4242.cjs; surowe wiersze, events.log i stdout.log tylko w scratchpadzie (znika przy czyszczeniu), więc anomalii #1, #2, #3 nie da się odtworzyć z samego repo. Opis użycia `smoke-60t-analyze.cjs <katalog-z-runs>` jest błędny: narzędzie wymaga katalogu NADRZĘDNEGO (z podkatalogiem `runs/`); z `runs/` zwraca same „undefined" (potwierdzone). Pole „Commit" raportu bez SHA.
5. Anomalie #1 i #2 (brak ekranu porażki/zatrzymania partii po utracie jedynego miasta; „bitwa" bez wojny w metryce) pozostawione „do weryfikacji" bez odniesienia do #257/#263 ani sprawdzenia logu; to kandydaci BŁĘDU GRY o priorytecie 1, identyczni na bazie (nie zarzut do kandydata FALI 959).
6. Różnica 4242 T56-57 (garnizon AI city99 3 vs 1; utrzymanie 320 vs 288) potwierdzona w danych (powtórka kandydata identyczna) jako jedyna rozbieżność KAND vs BAZA; przyczyna niewyizolowana i nie rozstrzygnięto, czy to skutek zamierzony FALI 959 (zbiórka generała). Raport poprawnie nie wnioskuje o szkodliwości.

## Ocena kryteriów binarnych
- 8 partii do T60: SPEŁNIONE (summary endTurn 60, stop null).
- Tabela 8 partii: SPEŁNIONE (odtworzona).
- Porównanie przy równym mapHash: SPEŁNIONE (4/4 pary).
- Lista anomalii z dowodem: SPEŁNIONE CZĘŚCIOWO (zarzuty 2, 4).
- Zero zmian gra/src: SPEŁNIONE.
- Raport zacommitowany: SPEŁNIONE.

## NASTĘPNY KROK
Obrona: uzupełnić zarzut 2 (kto przejął miasto w seed 7 T25; przyczyna zniknięcia w seed 2026 T32, z events.log), 3 (ostrzeżenia), 4 (dowody w repo, poprawka opisu użycia), 1 (jawnie zapisać, co jest maksimum i czego nie da się ustawić). Werdykt końcowy należy do Final Control.

## UWAGI-DLA-ORKIESTRATORA
- Q57=C w pełnej partii nadal NIE ZMIERZONO; na 4 ziarnach kandydat = baza (poza 4242 T56-57), czyli FALA 959 niczego nie psuje na zmierzonych punktach, ale mechanizm nie został tu wywołany.
- Kandydat BŁĘDU GRY: utrata miasta gracza przy `wars.withPlayer=0`; partia idzie dalej do T60 bez zatrzymania (sprawdzić względem #257/#263).
