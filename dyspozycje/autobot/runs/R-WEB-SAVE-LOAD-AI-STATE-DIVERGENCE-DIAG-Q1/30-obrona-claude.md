# OBRONA — R-WEB-SAVE-LOAD-AI-STATE-DIVERGENCE-DIAG-Q1 (Operator HAIKU, faza obrony, runda 2/5 → odpowiedź na zarzuty Evaluatora z commita 33a10d00c)

STATUS: FAIL (kryterium binarne nadal NIESPEŁNIONE: przyczyna t27 niepotwierdzona mutacją; brak naprawy gry)
DOMAIN: GAME
TEMAT: R-WEB-SAVE-LOAD-AI-STATE-DIVERGENCE-DIAG-Q1
GOAL: ustalić, czy po wczytaniu zapisu AI zachowuje się inaczej niż bez zapisu (egipt s4242, zapis T25, skarb AI właścicieli 4 i 7 od t27), które pola stanu AI nie są zapisywane, i potwierdzoną mutacją wskazać przyczynę rozjazdu; naprawa tylko po potwierdzeniu.
KANDYDAT BAZOWY: a0e8eb692 (checkout --detach). W tej rundzie NIE zmieniono kodu gry (gra/src bez zmian), NIE dodano patchy mutacji.

## Odpowiedź na zarzuty (każdy zarzut: PRZYJMUJĘ albo ODRZUCAM z dowodem)

1. (Kryterium binarne niespełnione, brak potwierdzonej mutacji i testu czerwony→zielony) — PRZYJMUJĘ. W tej rundzie NIE wykonano nowej mutacji (każdy przebieg Chromium ~7–8 min; runda nie zdążyła zamknąć mutacji na liście tras). Przyczyna t27 pozostaje NIEPOTWIERDZONA.

2. (Nie zrzucono wejść refreshTradeRoutes w t27) — PRZYJMUJĘ. Zweryfikowane statycznie (gra/src/main.ts ~20255–20275, wywołanie `recomputeTradeRoutesNow`): wejścia to `tradeCities` (filtr barbarzyńców z `cities`), `tradeRoutes` (poprzednie trasy, zapisywane w save.ts poles `tradeRoutes`), `map`, `cityBuilt`, `isAtWarFn` (status 'wojna'), `hasTradeTreatyFn` (`hasSzlakowTreaty(activeDeals)`), `tradeParams` i `tradeIncomeParams` (z `_menuDifficulty`), `buildAllTerritoryNodes()`, `ownerHasTradeTech`, `tradeContactBetween`. Wejścia NIEZRZUCONE w t27: tradeParams/tradeIncomeParams, prevTradeRoutes, hasTradeTreaty/isAtWar w t27, kolejność `cities`. Brak pomiaru = nie zamknięte.

3. (Eliminacja wejść sprawdzona tylko dla t25/t26) — PRZYJMUJĘ. Dane r5 (evidence/r5-diplo-tradetech-deals-t25-t26.txt) obejmują wyłącznie t25 i t26; rozjazd tras powstaje w odświeżeniu t26→t27.

4. (Brak patchy M1–M6 w repo) — PRZYJMUJĘ. W evidence/ są tylko `mutation-M8-restore-all-unsaved-caches.patch` i `diag-hook-AISTATE.patch` (oraz `diag-hooks-trace-dump-r2.patch`). Patchy M1, M3, M4, M5 nie zostały zapisane; nie da się ich odtworzyć z repo bez ponownego przebiegu. Ta runda ich nie odtwarza (brak czasu na pełne przebiegi).

5. (Niespójność dokumentacji: „w t26 wszystkie zrzucone pola AI są równe”) — PRZYJMUJĘ, z dowodem sprostowania. Artefakt evidence/r2-treasury-control-vs-save-t25-t31.txt, linie 1–2, pokazuje:
   - `t25 ... aidiag differ keys: aiGoldIncomeByOwner, aiFoodTickNetByOwner, cities, cityOrderState, citizenUpkeepByOwner, buildingResourceUpkeepByOwner, converterProducedLastTurnByOwner, unitResourceUpkeepByOwner`
   - `t26 ... aidiag differ keys: aiGoldIncomeByOwner, aiFoodTickNetByOwner, cities, citizenUpkeepByOwner, buildingResourceUpkeepByOwner, converterProducedLastTurnByOwner, unitResourceUpkeepByOwner`
   - evidence/maps-out-diag2.txt, linie 3–4: `t25 keys differing control vs save: [aiGoldIncomeByOwner, aiFoodTickNetByOwner]`, `t26 ... [aiGoldIncomeByOwner, aiFoodTickNetByOwner]`.
   **SPROSTOWANIE:** zdanie z r1 („w t26 wszystkie zrzucone pola AI są równe”) jest FAŁSZYWE. W t25 i t26 różnią się już: aiGoldIncomeByOwner, aiFoodTickNetByOwner oraz (w pełniejszym zrzucie) cities i pola upkeep. Równe są natomiast skarby (treasury) w t25–t26. Zdanie „1010/332 i 936/260” w UWAGACH pozostaje prawdziwe jako wartości t27 (nie t26).

6. (Bramki nie uruchomione przez operatora) — PRZYJMUJĘ i URUCHOMIONO w tej rundzie na a0e8eb692 (node_modules: `npm ci --ignore-scripts` w gra/, exit 0). Wyniki z surowego wyjścia:
   - `node node_modules/typescript/bin/tsc --noEmit` → exit 0
   - `tools/logic-test.cjs` → exit 0, „LOGIC OK (213/213)”
   - `tools/tech-tree-test.cjs` → exit 0, „tech-tree-test: 20 pass, 0 fail”
   - `tools/research-test.cjs` → exit 0, „PASSED: 33 / FAILED: 0 / TOTAL: 33”, „ALL GREEN”
   - `tools/unit-replace-test.cjs` → exit 0, „WSZYSTKIE TESTY ZIELONE (21/21)”, 0 wystąpień FAIL
   - `tools/combat-test.cjs` → exit 0, „COMBAT TEST: 6/6 pass”
   - `tools/unit-power-test.cjs` → exit 0, „=== unit-power-test: 6 pass, 0 fail ===”
   - `tools/save-block-pre-capital-test.cjs` → exit 0, „save-block-pre-capital: PASS=26 FAIL=0”
   - `tools/battle-save-disabled-test.cjs` → exit 0, „Wynik: 8 PASS / 0 FAIL”
   Bramki zielone na bazie a0e8eb692 (gra/src nietknięta, więc to potwierdzenie bazy, nie zmiany).

## Nowe ustalenia statyczne (dla następnej rundy, NIE potwierdzone pomiarem)

- `tradeContactBetween` (gra/src/main.ts ~10914): dla pary dwóch AI (bez gracza, ani barbarzyńców) zwraca `true` bezwarunkowo. Dla pary 4↔7 kontakt nie może więc być przyczyną różnicy tras 4↔7 — to zawęża hipotezy.
- `_menuDifficulty` (gra/src/main.ts:2188) jest przypisywany TYLKO w jednym miejscu (~50881, start nowej gry z parametrów setupu). Zapis (gra/src/game/save.ts) NIE zawiera pola poziomu trudności, a ścieżka wczytania (~52889 `tradeRoutes = saved.tradeRoutes`) go nie ustawia. Wszystkie wyliczenia tras (`loadTradeRouteParams`, `loadTradeRouteIncomeParams`) czytają `_menuDifficulty`. Kandydat H-DIFF: po wczytaniu w świeżej stronie `_menuDifficulty` może być innym poziomem niż w kontroli, co zmienia priorytet kandydatów tras (sortowanie po dochodzie, GOAL 3 R-HANDEL-LIMIT-TRAS-PELNY-Q1) dopiero wtedy, gdy wchodzi limit tras (t27: 90 tras). PRZECIW-DOWÓD (częściowy): gospodarka AI (pieniadz, praca, utrzymanie) równa w t25–t26, co byłoby mało prawdopodobne przy globalnie innym poziomie trudności. H-DIFF wymaga mutacji (zrzut `_menuDifficulty` w kontroli i w zapisie oraz przywrócenie w kopii) — NIE wykonano.
- Normalizator miast i `_menuDifficulty` to dwa różne wątki; nie mieszać bez pomiaru.

## TESTY / POMIARY w tej rundzie
- Bramki: patrz pkt 6 (wszystkie zielone na a0e8eb692).
- Nie wykonano: przebiegów Chromium (brak mutacji M-nowych, brak zrzutu wejść tras w t27).

## BLOKADY
- Kryterium binarne (przyczyna potwierdzona mutacją + naprawa czerwony→zielony) niespełnione.
- Czas: jeden przebieg zapisu/kontroli ~7–8 min; zostało za mało budżetu rundy na zrzut wejść tras i mutację.

## ZMIANY/COMMIT
- Zmieniony tylko ten raport: dyspozycje/autobot/runs/R-WEB-SAVE-LOAD-AI-STATE-DIVERGENCE-DIAG-Q1/30-obrona-claude.md
- Gra (gra/src, gra/data) bez zmian. `gra/node_modules` z `npm ci --ignore-scripts` (poza commitem, git-ignorowany).

## RUNDY
3/5 (obrona w rundzie 2 tematu; zarzuty Evaluatora rundy 2 przyjęte).

## NASTĘPNY KROK (runda 3, TEN SAM ID)
1. Zrzut w t26→t27 (kontrola vs zapis, ten sam seed/T25): wejścia `refreshTradeRoutes` — `_menuDifficulty`, `tradeParams`, `tradeIncomeParams`, `prevTradeRoutes` (pola), `isAtWar`/`hasTradeTreaty` dla każdej pary, kolejność `cities` przed `combined.sort`.
2. Mutacja H-DIFF: w kopii przywrócić `_menuDifficulty` z kontroli przy wczytaniu i sprawdzić, czy lista tras t27 jest równa. Jeśli nie — mutacja pola wejścia z pkt 1, które się różni.
3. Dopiero po potwierdzeniu: minimalna naprawa (pole w snapshocie, wstecznie zgodne) + test czerwony→zielony (egipt s4242 T25, skarb AI t27 = 936/260) + bramki z pkt 6.
4. Patche M1, M3, M4, M5 odtworzyć jako .patch albo oznaczyć jako nieodtwarzalne w raporcie.

NIE_ZMIERZONO: skarb AI po naprawie (brak naprawy); wpływ normalizatora miast na sesję (poza zakresem K3).

UWAGI-DLA-ORKIESTRATORA:
- Sprostowanie r1 (pkt 5) jest wiążące; raporty 10-operator-claude.md z zdaniem „t26 równe” nie należy czytać jako źródła.
- Narzędzia /tmp: użyto katalogu scratchpad dla wyników; /tmp/claude-0 należy do tej sesji.

DEPLOY/PUSH: NIE WYKONANO

---

## ARCHIWUM: obrona rundy 1 tematu (poprzednia wersja tego pliku, zachowana bez zmian)

STATUS: FAIL
DOMAIN: GAME
TEMAT: R-WEB-SAVE-LOAD-AI-STATE-DIVERGENCE-DIAG-Q1
GOAL: ustalić, czy po wczytaniu zapisu AI zachowuje się inaczej niż bez zapisu (K3: egipt s4242 T25, od t27 skarb AI właścicieli 4 i 7), które pola stanu AI nie są zapisywane, i potwierdzoną mutacją wskazać przyczynę rozjazdu; naprawa tylko po potwierdzeniu.
ZMIANY/COMMIT: obrona r1 (runda 2 tego samego ID). Baza: kandydat 01b571c76 (detach). Zmieniony wyłącznie ten plik raportu: `runs/R-WEB-SAVE-LOAD-AI-STATE-DIVERGENCE-DIAG-Q1/30-obrona-claude.md`. Gra NIETKNIĘTA (gra/src bez zmian). Nie uruchamiano nowych przebiegów przeglądarkowych w tej rundzie, nie wykonano mutacji, nie zmieniono narzędzi ani patchy. Commit: SHA w polu sha wyniku orkiestratora (zapis przez git add tej ścieżki).
TESTY:
- Weryfikacja zarzutów na surowych plikach evidence w repo (wykonane w tej rundzie, poleceniami grep/cat):
  * `grep -l "1010\|332" evidence/*` -> brak trafień (exit 1). Wartości zapisu 1010/332 NIE występują w żadnym pliku evidence. Potwierdza zarzut 2.
  * `evidence/skarb-out-*.txt` (wszystkie 5) zawierają t27 wyłącznie z wartościami 936 (owner 4) i 260 (owner 7); linie są ucięte na ~250 znakach. Plik nie etykietuje, która seria (kontrola czy zapis) jest pokazana. Potwierdza zarzut 2 i część zarzutu 3 (wynik M6 nie daje rozróżnienia kontrola/zapis).
  * `evidence/maps-out-diag2.txt` (bazowy przebieg bez mutacji): "keys differing control vs save" dla t25 = [aiGoldIncomeByOwner, aiFoodTickNetByOwner], dla t26 = [aiGoldIncomeByOwner, aiFoodTickNetByOwner], od t27 dochodzi aiSkarbiecByOwner, od t30 aiTargetMemoryByOwner. Zatem zdanie z 10-operator-claude.md „w t26 wszystkie zrzucone pola AI są równe” jest FAŁSZYWE. Potwierdza zarzut 4.
  * `evidence/maps-out-m6.txt`: PRE vs POST = [cities, cityOrderState]; control vs save: t25 [cities, cityOrderState], t26 [cities], t27 [aiSkarbiecByOwner, aiGoldIncomeByOwner, cities], t29 +cityProd, t30 +scal, +aiTargetMemoryByOwner. Potwierdza zarzut 3.
  * Kod (gra/src/main.ts, grep `aiGoldIncomeByOwner`): jedyne `.set(` to linia 45010 (wewnątrz ticku AI, bank skarbca per owner); `.clear()` w liniach 11935, 51558 i 53848; w ścieżce wczytania (okolica linii 53848, komentarz „Audyt #44”) jest czyszczenie aiSkarbiecByOwner, aiGoldIncomeByOwner, aiFoodTickNetByOwner, po którym następuje przywrócenie wyłącznie aiSkarbiecByOwner z saved.meta. aiGoldIncomeByOwner NIE jest przywracane z zapisu. Czytanie: `aiPurchaseReserveInputs` (main.ts ok. linii 40220–40272) zwraca `{}` (dawna bramka), gdy `aiGoldIncomeByOwner.get(ownerId) === undefined`. To jest fakt z kodu, nie wynik pomiaru.
- Bramki: NIE URUCHAMIANO w tej rundzie (zmiana dotyczy tylko raportu; brak zmian kodu gry i narzędzi). Bramki z rundy r1 (tsc, logic-test 213/213, tech-tree 20/0, research 33/33, combat 6/6, unit-replace 21/21, unit-power 6/0, save-block-pre-capital PASS=26, battle-save-disabled 8/0) pozostają ważne dla bazy 01b571c76 tylko jako zgłoszenie operatora r1, nieponowione.

BLOKADY:
- Kryterium binarne z zarzutu 1 (przyczyna potwierdzona mutacją + naprawa + test czerwony->zielony) NADAL NIESPEŁNIONE. Ta runda NIE wykonała kroków 1–3 z „NASTĘPNY KROK” r1 (instrumentacja sumEconomyForOwner, pełny zrzut cityOrderState/diplomacyRelations, mutacja z testem). Powód: decyzja zakresu tej rundy — obrona ogranicza się do weryfikacji zarzutów i korekty dowodów; przebiegi Chromium (7-minutowe, dzielone na wywołania) nie zostały uruchomione. Nie jest to przeszkoda techniczna: `/usr/bin/google-chrome`, `/tmp/code-sign` i dysk są dostępne (11 GB wolne, `/` 72% zajęte).
- Mutacje M1–M5 i M6 NIE są odtwarzalne z repo: w `evidence/` jest tylko `diag-hook-AISTATE.patch` (hook zrzutu). Patche mutacji (przywrócenia i normalizacji) nie zostały zapisane (zarzut 6 przyjęty).
- Wartości 1010/332 nie mają artefaktu w repo; JSON-y przebiegów (~8 MB) nadal poza repo (zarzut 2 przyjęty).

ZARZUTY — ODPOWIEDZI:

1. (Kryterium binarne niespełnione, brak naprawy, brak dowodu artefaktu, brak testu czerwony->zielony; Operator sam FAIL.)
   PRZYJMUJĘ. Przyczyna t27 nadal NIEPOTWIERDZONA. Ta runda nie dodaje mutacji ani testu. Stan werdyktu: FAIL. Nowe hipotezy (sekcja „HIPOTEZY DO SPRAWDZENIA”) są wskazówkami, nie przyczyną.

2. (Evidence nie dowodzi liczb: skarb-out-*.txt zawiera t27 tylko z 936/260; wartości 1010/332 nie występują w evidence; linie ucięte; surowe JSON-y nie w repo.)
   PRZYJMUJĘ. Dowód: `grep -l "1010\|332" evidence/*` -> brak trafień. Liczby 1010/332 są w raporcie r1 bez artefaktu. Nie wolno ich traktować jako zweryfikowane w repo; w repo potwierdzone są tylko 936/260 (jedna seria, nieoznaczona). Korekta: wartości zapisu t27 = NIE DOKUMENTOWANE w repo.

3. (M6 jest w evidence, ale raport opisuje tylko M1–M5; zrzut M6 pokazuje inne klucze.)
   PRZYJMUJĘ. M6 dodaję do raportu. Z evidence wynika: M6 zmienia klucze PRE vs POST na [cities, cityOrderState] (inaczej niż M4/M5, gdzie dochodzą citizen/building/converter/unit upkeep). Definicja operacyjna M6 NIE jest zapisana w repo (brak patcha i opisu), więc nie mogę jej opisać mechanicznie. Wynik skarbu M6 (936/260) jest bez etykiety serii, więc nie wnosi dowodu o rozjeździe.

4. (Wskazówka nie ściągnięta: cities różni się kontrola vs zapis już w t25/t26; aiGoldIncome/aiFoodTickNet różnią się w t25/t26 przy równych skarbach; pierwszy różniący się składnik ekonomii AI (T26, owner 4 i 7) nie wyizolowany; krok z rozbiciem sumEconomyForOwner niewykonany.)
   PRZYJMUJĘ. Dowód z `evidence/maps-out-diag2.txt`: t25 i t26 różnią się aiGoldIncomeByOwner i aiFoodTickNetByOwner (control vs save). Zdanie „w t26 wszystkie zrzucone pola AI są równe” z 10-operator-claude.md jest FAŁSZYWE i zostaje skorygowane w tej rundzie (poniżej). Rozbicie sumEconomyForOwner i pierwszy różniący się składnik NIE wykonane.

5. (Mutacje niewyczerpujące: cityOrderState, kolejność iteracji, diplomacyRelations/playerStateByHuman, RNG strumieni AI nietestowane; dispatch wymagał tabeli pól AI zapisywane/niezapisywane x równe/różne, raport daje listę opisową.)
   PRZYJMUJĘ. Tabela poniżej, z danych evidence. Komórki bez pomiaru oznaczono NIE ZMIERZONO.

   | Pole AI | Zapisywane (PRE=POST, bazowy diag2) | Równe control vs save | Pierwszy t z różnicą (diag2) |
   |---|---|---|---|
   | aiSkarbiecByOwner | TAK (PRE=POST) | TAK do t26 | t27 |
   | aiGoldIncomeByOwner | NIE (PRE≠POST, po wczytaniu brak; kod: clear w ścieżce wczytania, brak przywrócenia) | NIE | t25 |
   | aiFoodTickNetByOwner | NIE (PRE≠POST; jak wyżej) | NIE | t25 |
   | aiTargetMemoryByOwner | TAK (PRE=POST) | TAK do t29 | t30 |
   | aiPracaPoolByOwner, aiNaukaPoolByOwner, aiBadanaByOwner, aiImprovementBudgetByOwner, aiSliderStateByOwner, aiWonderPracaTickByCity, aiWonderStuckTurnsByOwner, aiGarrisonUnitIdByOwner, aiCityGarrisonNeedByCityId, aiGeneralWarCampaignByOwner, aiAiPeaceRequestByPairKey, aiOwnerCivMap, siegeAiStateByKey, nnsAiOverrides, aiResearchDone, aiOneShot* (Gift/TradeAgreement/Barter/Audience/MarchPassage), aiCsFailCount/TrybutSince/WasalSince, aiNnsHoldOwners, aiNnsUncoveredOwners, aiSurplusRedirectedOwners | TAK (PRE=POST, diag2 nie wymienia ich w różnicach) | TAK (diag2, t25–t31) | brak różnicy w diag2 |
   | cityOrderState | NIE ZMIERZONO w baseline (w diag2 PRE=POST); różnica PRE≠POST tylko w przebiegach M4–M6 (zależnych od mutacji) | NIE ZMIERZONO w baseline | t25 w M6 |
   | cities / cityProd | NIE w baseline (diag2 równe do t26); w M4–M6 różne (normalizacja z mutacji) | t27 w M4 (kontrola vs zapis) | t25 (M4–M6) |
   | citizenUpkeepByOwner, buildingResourceUpkeepByOwner, converterProducedLastTurnByOwner, unitResourceUpkeepByOwner | NIE ZMIERZONO w baseline; różne PRE≠POST tylko w M4/M5 | NIE ZMIERZONO w baseline | t25 (M4/M5) |
   | diplomacyRelations, playerStateByHuman, pola jednostek poza id/owner/położeniem, stan RNG strumieni AI (gameStreamRng) | NIE ZMIERZONO | NIE ZMIERZONO | NIE ZMIERZONO |

   Uwaga: w przebiegach M4–M6 PRE≠POST dla pól upkeep i cities dotyczy zmienionego ładowania (mutacja), więc NIE jest to dowód stanu bazowego. Bazowo (diag2) różnią się wyłącznie aiGoldIncomeByOwner i aiFoodTickNetByOwner.

6. (Mutacje M1–M5 nie są utrwalone jako patche; brak odtwarzalności.)
   PRZYJMUJĘ. Repo zawiera tylko `evidence/diag-hook-AISTATE.patch`. Patche M1–M5 i M6 nie zostały zapisane; odtworzenie z samego opisu nie jest możliwe bez zgadywania. Naprawa w kolejnej rundzie: każda mutacja jako osobny patch w `evidence/` z nazwą M1..M6 i opisem punktu przywrócenia.

HIPOTEZY DO SPRAWDZENIA (z kodu i evidence, nie potwierdzone):
- H1: po wczytaniu aiGoldIncomeByOwner jest pusta (clear w ścieżce wczytania, brak przywrócenia z zapisu; jedyne .set w ticku AI, main.ts ok. linii 45010). Do czasu pierwszego ticku po wczytaniu `aiPurchaseReserveInputs` zwraca `{}`, czyli inną regułę zakupu niż w kontroli, gdzie mapa ma wartość z ostatniego ticku. To zgadza się z różnicą aiGoldIncome już w t25/t26 (diag2). Przeciw H1: mutacja M1 przywracała tę mapę i nie zmieniła skarbu t27 (wynik M1 zarejestrowany w r1). M1 nie opisuje miejsca przywrócenia względem ticku, więc H1 NIE jest wykluczona, ale też nie potwierdzona. Test rozstrzygający: zrzut wyniku `aiPurchaseReserveInputs` (undefined vs wartość) dla owner 4 i 7 w t26, kontrola vs zapis.
- H2: cityOrderState i kolejność iteracji map po wczytaniu (nie zmierzone w baseline).
- H3: RNG strumieni AI (nie zmierzone).

KOREKTY RAPORTU r1 (ten sam ID):
- Zdanie „w t26 wszystkie zrzucone pola AI są równe” => NIEPRAWDA (diag2: t26 różni się aiGoldIncomeByOwner i aiFoodTickNetByOwner).
- „aiSkarbiecByOwner i aiGoldIncomeByOwner różnią się dopiero w t27” => NIEPRAWDA dla aiGoldIncomeByOwner (różni się od t25).
- Liczby zapisu 1010/332 => NIE DOKUMENTOWANE w repo.

RUNDY: 2/5 (runda obrony tego samego ID; po r1 FAIL). Werdykt FC: do wystawienia po kolejnej rundzie z wynikiem H1 lub innym potwierdzeniem.
NASTĘPNY KROK (runda 3, TEN SAM ID):
 1. Zapisać mutacje M1–M6 jako patche w evidence/ (opis punktu przywrócenia dla każdej).
 2. Zrzut aiPurchaseReserveInputs (undefined vs wartość) dla owner 4 i 7 w t26 kontrola vs zapis (test H1), plus rozbicie sumEconomyForOwner w T26.
 3. Jeśli H1 potwierdzona: mutacja przywracająca aiGoldIncomeByOwner w momencie wczytania, test czerwony->zielony na egipt s4242 T25 (skarb AI t27 równy kontroli); bez tego pozostaje FAIL.
 4. Pełna tabela z pkt 5 uzupełniona o baseline dla cityOrderState, upkeep maps i diplomacyRelations.
UWAGI-DLA-ORKIESTRATORA:
- Potwierdzenie zarzutów 1–6 nie zmienia werdyktu FAIL; ta runda jest korektą dowodów, nie naprawą.
- H1 wskazuje konkretny kod do sprawdzenia: gra/src/main.ts (ścieżka wczytania ok. linii 53848; aiPurchaseReserveInputs ok. 40220–40272; tick ok. 45010). Zalecam wykonanie testu H1 w rundzie 3 przed dalszą instrumentacją.
- Normalizator wczytania (budowaLista/magazynZywnosci/postepBudynkowUsuniete/podzialPracy) bez wpływu na skarb w M4 — bez zmian względem r1.
DEPLOY/PUSH: NIE WYKONANO
